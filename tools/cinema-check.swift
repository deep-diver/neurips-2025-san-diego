// Compile with swiftc -parse-as-library tools/cinema-check.swift -o tmp/check-tour
// Decodes through the user's Mac media stack. Use a frame count to check a
// silent reel, or omit it to require the complete 48 s stereo deliverable.
import Foundation
import AVFoundation
import CoreMedia
import CoreVideo

struct CheckError: Error, CustomStringConvertible {
    let description: String
    init(_ message: String) { description = message }
}

@main
struct InspectTour {
    static func main() async throws {
        let args = CommandLine.arguments
        guard args.count >= 2 else { throw CheckError("Missing input file") }
        let expected = args.count > 2 ? Int(args[2])! : 2880
        let url = URL(fileURLWithPath: args[1])
        let movie = AVURLAsset(url: url, options: [AVURLAssetPreferPreciseDurationAndTimingKey: true])
        guard try await movie.load(.isPlayable), let track = try await movie.loadTracks(withMediaType: .video).first else {
            throw CheckError("Video is not playable")
        }
        let (time, size, rate) = try await track.load(.timeRange,.naturalSize,.nominalFrameRate)
        let span = Double(expected) / 60
        guard abs(time.duration.seconds - span) < 0.0001 && abs(time.start.seconds) < 0.0001 && abs(rate - 60) < 0.0001 else {
            throw CheckError("Unexpected track timing \(time), rate \(rate)")
        }
        guard [7680,3840].contains(size.width) && size.height == size.width * 9 / 16 else { throw CheckError("Bad resolution \(size)") }
        let format = size.width == 7680 ? kCVPixelFormatType_420YpCbCr10BiPlanarVideoRange : kCVPixelFormatType_420YpCbCr8BiPlanarVideoRange
        print("Opening \(url.lastPathComponent) at \(Int(size.width)) × \(Int(size.height))  \(rate) fps  \(span) s")
        let chapterFrames = [0,264,492,696,918,1152,1464,1674,1872,2202,2538,2880]
        let groups = try await movie.loadChapterMetadataGroups(bestMatchingPreferredLanguages: ["en", "und"])
        if args.count == 2 || !groups.isEmpty {
            let required = chapterFrames.filter { $0 < expected }
            guard required.count == groups.count else { throw CheckError("Expected \(required.count) chapters, saw \(groups.count)") }
            for (i,group) in groups.enumerated() {
                let chapter = group.timeRange
                let target = Double(required[i]) / 60
                let end = Double(chapterFrames[i+1]) / 60
                guard abs(chapter.start.seconds-target)<0.0001 && abs(chapter.end.seconds-end)<0.0001,
                      let title = group.items.first(where: { $0.commonKey == .commonKeyTitle }),
                      let text = try await title.load(.stringValue), !text.isEmpty else { throw CheckError("Wrong chapter \(i+1)") }
            }
            print("Verified \(groups.count) chapter names and edit points")
        }
        if args.count == 2 || !groups.isEmpty {
            guard let audio = try await movie.loadTracks(withMediaType:.audio).first else { throw CheckError("Missing audio track") }
            let (timing,formats) = try await audio.load(.timeRange,.formatDescriptions)
            guard let desc = formats.first, let channel = CMAudioFormatDescriptionGetStreamBasicDescription(desc)?.pointee,
                  channel.mChannelsPerFrame == 2, channel.mSampleRate == 48000,
                  abs(timing.start.seconds) < 0.0001, abs(timing.duration.seconds-span) < 0.0001
            else { throw CheckError("Audio format or timing \(timing)") }
            print("Stereo \(channel.mSampleRate) Hz  \(timing.duration.seconds) s")
        }
        guard let desc = try await track.load(.formatDescriptions).first else { throw CheckError("Missing format") }
        let transfer = CMFormatDescriptionGetExtension(desc,extensionKey:kCMFormatDescriptionExtension_TransferFunction) as? String
        let gamut = CMFormatDescriptionGetExtension(desc,extensionKey:kCMFormatDescriptionExtension_ColorPrimaries) as? String
        let matrix = CMFormatDescriptionGetExtension(desc,extensionKey:kCMFormatDescriptionExtension_YCbCrMatrix) as? String
        guard [gamut,transfer,matrix].allSatisfy({$0?.contains("709") == true}) else { throw CheckError("Invalid color information") }
        let reader = try AVAssetReader(asset: movie)
        let output = AVAssetReaderTrackOutput(track: track, outputSettings: [kCVPixelBufferPixelFormatTypeKey as String:format])
        output.alwaysCopiesSampleData = false
        guard reader.canAdd(output) else { throw CheckError("Cannot decode requested format") }
        reader.add(output)
        guard reader.startReading() else { throw reader.error ?? CheckError("Reader did not start") }
        let start = Date()
        var count = 0, last = UInt64(0)
        var previousValues = [UInt16]()
        var changes = [(Int,Double)]()
        // Sample the decoded luma on a grid. Empty or identical consecutive
        // frames are errors in this continuously moving camera sequence.
        while let sample = output.copyNextSampleBuffer() {
            let pts = CMSampleBufferGetPresentationTimeStamp(sample)
            guard abs(pts.seconds-Double(count)/60) < 0.00005 else { throw CheckError("Timing gap at frame \(count) (\(pts.seconds))") }
            guard let image = CMSampleBufferGetImageBuffer(sample),
                  CVPixelBufferGetWidth(image) == Int(size.width),
                  CVPixelBufferGetHeight(image) == Int(size.height),
                  CVPixelBufferGetPixelFormatType(image) == format else { throw CheckError("Decoded pixel format, frame \(count)") }
            CVPixelBufferLockBaseAddress(image, .readOnly)
            let base = CVPixelBufferGetBaseAddressOfPlane(image,0)!
            let strideY = CVPixelBufferGetBytesPerRowOfPlane(image,0)
            var signature: UInt64 = 0, low = 1023, high = 0
            var values = [UInt16]()
            var delta = 0
            values.reserveCapacity(8800)
            for y in stride(from: 25, to: Int(size.height), by: 63) {
                let row = base.advanced(by:y * strideY)
                for x in stride(from: 19, to: Int(size.width), by: 61) {
                    let value = format == kCVPixelFormatType_420YpCbCr10BiPlanarVideoRange ?
                      Int(row.load(fromByteOffset:2*x,as:UInt16.self) >> 6) :
                      Int(row.load(fromByteOffset:x,as:UInt8.self)) * 4
                    if count > 0 { delta += abs(value - Int(previousValues[values.count])) }
                    values.append(UInt16(value))
                    low = min(low,value)
                    high = max(high,value)
                    signature = signature &* 16777619 ^ UInt64(value)
                }
            }
            CVPixelBufferUnlockBaseAddress(image,.readOnly)
            guard signature != last && high-low > 100 else { throw CheckError("Empty or repeated image, frame \(count)") }
            if count > 0 { changes.append((count,Double(delta) / Double(values.count*4))) }
            previousValues = values
            last = signature
            count += 1
        }
        guard count == expected && reader.status == .completed else {
            throw reader.error ?? CheckError("Decoded \(count) of \(expected)")
        }
        if !groups.isEmpty {
            // Check cuts against decoded pixels too. A ten-frame skew in the
            // joined file could otherwise be missed by a pure timestamp test.
            let expectedCuts = Set(chapterFrames.filter { $0 > 0 && $0 < expected })
            for cut in expectedCuts {
                let step = changes[cut-1].1
                let nearby = max(changes[cut-2].1,changes[cut].1)
                guard step > max(nearby*1.5,8.0) else {throw CheckError("Missing cut at frame \(cut)") }
            }
            let largest = changes.filter { !expectedCuts.contains($0.0) }.sorted { $0.1 > $1.1 }.prefix(4)
            let deltaList = largest.map { String(format:"%d (%.2f)",$0.0,$0.1) }
            print("Largest in-shot luma changes at frames",deltaList.joined(separator:", "))
        }
        print("Verified \(count) distinct decoded frames, \(Int(Double(count) / -start.timeIntervalSinceNow)) fps read throughput")
    }
}
