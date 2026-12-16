import {tr,english} from '../language'
import {receptions} from '../reception'
import {voyageHTML} from './voyage'
import {dayString, sessions} from '../program'
import type {Venue} from '../venue'
import {action, closeButton, esc, ic, kbd, link, num} from './dom'
export const shell=`<div id="hud">
 <div class="brand"><img alt="" src="./icon.svg"><div><h1>NeurIPS <span>2025</span></h1><small>SAN DIEGO</small></div></div>
 <div class="navigator">
  <div class="main-group glass">
   <button class="hud-search" data-act="browse:poster" title="${tr("Search papers (/)","논문 검색 (/)")}">${ic('Search',19)}<span>${tr("Papers","논문 찾기")}</span>${kbd('/')}</button>
   <button class="hud-oral" data-act="browse:talk" title="${tr("Oral presentations (O)","구두 발표 (O)")}">${ic('Mic',19)}<span>${tr("Talks","구두 발표")}</span></button>
   <button class="hud-expo" data-act="expo" aria-label="${tr("Exhibit hall","기업 전시홀")}" title="${tr("Exhibit hall (X)","기업 전시홀 (X)")}">${ic('Store',19)}<span>${tr("Exhibits","기업 전시")}</span></button>
   <button data-act="map" aria-label="${tr("Venue map","행사장 지도")}" title="${tr("Venue map (M)","행사장 지도 (M)")}">${ic('Map',19)}<span>${tr("Map","지도")}</span></button>
   ${action('browse:book','Bookmark',tr("Notebook (B)","연구 노트 (B)"),'saved')}
  </div>
  <div class="side-group glass">
   ${action('sound','Volume2',tr("Ambience","현장음"),'speaker')}
   ${action('full','Maximize',tr("Full screen (F)","전체 화면 (F)"),'fullscreen')}
   ${action('prefs','Settings2',tr("Settings and controls (H)","설정 및 조작법 (H)"))}
  </div>
 </div>
 <div id="crosshair"></div><div id="perf" class="glass" hidden></div>
 <button id="mini" class="glass" data-act="map" title="${tr("Venue map · M","행사장 지도 · M")}">
  <div class="mini-box"><canvas id="radar" aria-hidden="true"></canvas><span id="level-tag"></span>${kbd('M')}</div>
  <div class="place-name">${ic('MapPin',15)}<strong id="here"></strong>${ic('ChevronRight',13)}</div>
 </button>
 ${voyageHTML}
 <div class="lower">
  <button id="trip" class="glass" data-act="canceltrip" hidden>${ic('Footprints')}<span></span><small></small>${ic('X',16)}</button>
  <button id="context" class="glass" data-act="focus" hidden></button>
  <div id="guide" class="glass">
    <span>${kbd('W')}${kbd('A')}${kbd('S')}${kbd('D')}<b>${tr("Move","이동")}</b></span><i></i>
    <span>${ic('MousePointer2',16)}<b>${tr("Drag to look around","드래그로 둘러보기")}</b></span><i></i>
    <span>${kbd('E')}<b>${tr("Explore","살펴보기")}</b></span>
    ${action('dismiss','X',tr("Hide tips","안내 숨기기"),'',13)}
  </div>
 </div>
 <div class="session-clock glass">
   <button data-act="schedule" id="cal"></button>
   <div class="session-nav">${action('minus','ChevronLeft',tr("Previous session","이전 세션"),'',16)}${action('plus','ChevronRight',tr("Next session","다음 세션"),'',16)}</div>
 </div>
 <div class="touch" id="joystick"><div></div></div>
 <button class="touch e-button glass" data-act="focus">E</button>
</div>
<div id="watch" hidden></div>
<div class="fade"></div>
<dialog id="window" aria-label="${tr("Conference guide","학회 도우미")}"></dialog>
<div id="toast" role="status" aria-live="polite" hidden></div>`
function receptionButton(v:Venue,name:keyof typeof receptions){
 const event=receptions[name],on=v.reception===name
 return `<button data-act="reception:${name}" class="session-row reception-time ${on?'current':''}">
     <b>${ic('Sparkles',20)}</b><div><strong>${event.day}　${event.name}</strong>
     <span>${event.hours} ${tr("· Sails Pavilion","· 세일스 파빌리온")}</span>
     <small>${tr("Round tables and a terrace buffet","원탁 모임 · 테라스 뷔페")}</small></div>${ic(on?'Check':'ChevronRight')}</button>`
}
export function calendar(v:Venue){
 return `<div class="standard">
  <div class="cap"><h2>${tr("Choose a session","세션 선택")}</h2>${closeButton()}</div>
  <div class="scroller standard-content">
   <p>${tr("Each session pairs oral presentations with the posters that follow. All times are local to San Diego (PST).","샌디에이고 현지 시각을 기준으로 구두 발표와 이어지는 포스터 전시를 한 묶음으로 볼 수 있습니다.")}</p>
   <div class="daylist">${receptionButton(v,'welcome')}${sessions.map(s=>{
    const q=v.program.sessions[s]
    const n=v.program.talks.filter(t=>t.session===s).length
    return `<button data-act="session:${s}" class="session-row ${!v.reception&&s===v.session?'current':''}"><b>S${s}</b><div>
     <strong>${dayString(q.day)}　${s%2?tr("Morning","오전"):tr("Afternoon","오후")}</strong>
     <span>${tr("Talks","구두")} ${s%2?'10:00':'15:30'} ${tr("· Posters","· 포스터")} ${q.start} – ${q.end}</span>
     <small>${tr(n+' talks · '+num(v.program.inSession(s).length)+' posters','발표 '+n+'편 · 포스터 '+num(v.program.inSession(s).length)+'편')}</small>
     </div>${!v.reception&&s===v.session?ic('Check'):ic('ChevronRight')}</button>`
   }).join('')}${receptionButton(v,'farewell')}</div>
   <button class="buffet-link" data-act="buffet">${ic('Footprints',16)} ${tr("Go to the terrace buffet","베이사이드 뷔페로 바로 이동")} ${ic('ArrowRight',16)}</button>
  </div>
 </div>`
}
function keys(){
 const keyMap=[['W A S D',tr("Move","이동")],['Shift',tr("Walk faster","빠르게 걷기")],[tr("Drag","드래그"),tr("Look around","시선 돌리기")],[tr("Click floor","바닥 클릭"),tr("Walk to that spot","그곳까지 걷기")],['E',tr("Open a poster, booth or talk","포스터 · 부스 · 발표 열기")],['Z',tr("Hold to zoom","누르는 동안 확대")],['M',tr("Venue map","행사장 지도")],['T',tr("Sessions and receptions","세션 · 리셉션")],['/',tr("Search papers","논문 검색")],['O',tr("Browse talks","구두 발표 목록")],['X',tr("Find exhibitors and booths","기업·부스 검색")],['B',tr("Notebook","연구 노트")],['V',tr("Show or hide the HUD","화면 안내 숨기기 · 표시")],['L',tr("Lock pointer","마우스 고정")],['F',tr("Full screen","전체 화면")],['H',tr("Settings and controls","설정 및 조작법")],['Esc',tr("Close or stop walking","닫기 · 걷기 취소")]]
 return '<div class="controls">'+keyMap.map(([k,l])=>'<div><span>'+k.split(' ').map(kbd).join('')+'</span>'+l+'</div>').join('')+'</div>'
}
export function prefs(v:Venue){
 return `<div class="standard">
 <div class="cap"><h2>${tr("Settings and controls","설정 및 조작법")}</h2>${closeButton()}</div>
 <div class="scroller standard-content">
 <div class="setup">
 <div class="set language"><label>${tr("Language","언어")}</label><div class="quality">
 <button class="chip${english?' selected':''}" lang="en" data-act="language:en" aria-pressed="${english}">English</button>
 <button class="chip${english?'':' selected'}" lang="ko" data-act="language:ko" aria-pressed="${!english}">한국어</button>
 </div></div>
 <div class="set"><label>${tr("Graphics quality","그래픽 품질")}</label><div class="quality">${(['low','medium','high','ultra'] as const).map((q,i)=>'<button class="chip '+(v.lens.quality===q?'selected':'')+'" data-act="quality:'+q+'">'+[tr("Low","절전"),tr("Balanced","균형"),tr("High","높음"),tr("Ultra","울트라")][i]+'</button>').join('')}</div></div>
 <div id="resolution"></div>
 <div class="set" id="anti-aliasing" ${v.lens.quality==='ultra'?'':'hidden'}><label for="stabilize">${tr("Reduce shimmer on fine details (TAA)","가느다란 선의 깜빡임 완화 (TAA)")}</label><input id="stabilize" class="switch" type="checkbox" ${v.lens.stabilize?'checked':''}></div>
 <div class="set" id="lens-blur" ${v.lens.quality==='ultra'?'':'hidden'}><label for="focus-zoom">${tr("Depth of field while zooming (Z)","확대 시 피사계 심도 효과 (Z)")}</label><input id="focus-zoom" class="switch" type="checkbox" ${v.lens.focusOnZoom?'checked':''}></div>
 <div class="set weathers"><label>${tr("Outdoor lighting","바깥 풍경")}</label><div class="quality">${(['auto','clear','cloud','late','sunset','dusk','night'] as const).map((s,i)=>'<button class="chip '+((v.reception?'night':v.daylight)===s?'selected':'')+'" data-act="daylight:'+s+'">'+[tr("Session","세션별"),tr("Clear","맑음"),tr("Clouds","구름"),tr("Late day","오후"),tr("Sunset","노을"),tr("Dusk","초저녁"),tr("Night","밤")][i]+'</button>').join('')}</div></div>
 <div class="set"><label for="fps">${tr("Show frame rate","화면에 프레임률 표시")}</label><input id="fps" class="switch" type="checkbox"></div>
 <div class="set"><label for="ambient">${tr("Ambience","현장음")}</label><input id="ambient" type="range" min="0" max="100" value="${v.sound.active?v.sound.volume*100:0}"></div>
 <div class="set"><label for="broadcast">${tr("Play AI guides in talk rooms","발표실에서 AI 해설 자동 재생")}</label><input id="broadcast" class="switch" type="checkbox" ${v.sound.broadcast?'checked':''}></div>
 <div class="set"><label for="sensitivity">${tr("Look sensitivity","시선 감도")}</label><input id="sensitivity" type="range" min="0.32" max="2.2" step="0.02" value="${v.sensitivity}"></div>
 <div class="set"><label for="motion">${tr("Head bob and ferry sway","걸음과 물결에 따른 시점 흔들림")}</label><input id="motion" class="switch" type="checkbox" ${v.bob?'checked':''}></div></div>
 <h3>${tr("Exploring the venue","탐방하기")}</h3>
 <p>${tr("Click a nearby poster, or aim the center dot at it and press E. In a talk room, the English AI guides play in sequence. Press E to take a seat and keep listening, or open the official recording. Press Esc to leave your seat and silence the guide until you return.","가까운 포스터를 클릭하거나 화면 중앙의 점을 맞추고 E를 누르세요. 발표실에 들어서면 한국어 해설이 순서대로 나옵니다. E로 앉아서 이어 듣거나 공식 녹화를 여세요. Esc로 일어나면 다음 입장까지 해설이 멈춥니다.")}</p>
 ${keys()}
 <p>${tr("For a guided poster, open the poster list with / and choose Oral under All tracks. Open the paper and select Hear the poster guide, or aim at its board and press G. Press P to see the virtual presenter up close and Z to read the poster while you listen.","/로 포스터 목록을 열고 유형에서 구두 채택을 고르세요. 논문 정보에서 포스터 앞에서 해설 듣기를 누르거나, 보드를 바라보고 G를 누르세요. P로 가상 발표자를 가까이 보고 Z로 해설을 들으며 포스터를 확대할 수 있습니다.")}</p>
 <p>${tr("While seated, press Z to enlarge the screen. Use 1, 2 and 3 to jump between chapters. Space plays or pauses, C toggles captions, and the arrow keys skip five seconds. Move the pointer, tap or press V to bring back hidden controls.","객석에서 Z를 누르면 해설 화면이 커집니다. 1 · 2 · 3으로 장을 고르고, 스페이스바로 재생하거나 멈추세요. C는 자막, 좌우 방향키는 5초 이동입니다. 조작 버튼이 사라지면 마우스를 움직이거나 화면을 탭하거나 V를 누르세요.")}</p>
 <p>${tr("Find the ferry landing on the Bayside map and press E by the sign to board. Walk around the deck or press R for a view of the convention center and C for Coronado. Press the same key again or move to resume walking. Use Space to pause the boat, 1, 2 and 3 to control speed, and Esc to return to the dock.","지도에서 베이사이드의 페리 선착장을 선택하고 안내판 앞에서 E로 승선하세요. 갑판에서도 자유롭게 걸을 수 있습니다. R은 학회장 쪽, C는 코로나도 쪽을 비춥니다. 한 번 더 누르거나 걸으면 갑판 시점으로 돌아옵니다. 스페이스바로 배를 멈출 수 있습니다. 운항 속도는 1 · 2 · 3으로 바꾸고 Esc를 누르면 선착장으로 돌아옵니다.")}</p>
 <p>${tr("Hold Z or the right mouse button to zoom. On touchscreens, move with the left joystick and drag on the right to look around. Touch and hold to zoom, then drag to aim. Pinch an open poster to enlarge it.","Z 또는 마우스 오른쪽 버튼을 누르면 확대됩니다. 터치 기기에서는 왼쪽 조이스틱으로 이동하고 오른쪽 화면을 쓸어 둘러보세요. 화면을 길게 누르면 확대됩니다. 확대된 상태에서도 시선을 돌릴 수 있습니다. 포스터 뷰어에서는 두 손가락으로 확대할 수 있습니다.")}</p>
 <div class="help-jumps"><button class="soft" data-act="home">${ic('RotateCcw',16)}${tr("Return to entrance","시작점으로")}</button><button class="soft" data-act="lock">${ic('Crosshair',16)}${tr("Lock pointer","마우스 고정")}</button></div>
 <details><summary>${tr("About the reconstruction","재현 범위와 출처")}</summary>
 <p>${tr("Explore the San Diego program of NeurIPS 2025 in this unofficial 3D recreation. The layout and distances are approximations based on floor plans and photos. The people, stage performances, ambience and condensed ferry ride are simulated.","NeurIPS 2025 샌디에이고 본회의를 탐방하는 비공식 3D 재구성입니다. 행사장 도면과 사진을 참고해 주요 공간과 이동 거리를 조정했습니다. 인물, 동작, 무대 연출, 현장음과 페리의 단축 왕복 코스는 시뮬레이션입니다.")}</p>
 <p>${tr("Titles, authors, times, board numbers, abstracts and available posters come from the NeurIPS program. AI voices read original guides based on public abstracts. Open the official recordings to hear the speakers.","제목, 저자, 일정, 보드 번호, 초록, 공개 포스터는 NeurIPS 프로그램에서 가져왔습니다. 한국어 해설은 공개 초록을 바탕으로 작성하고 일반 합성 음성으로 읽습니다. 실제 발표자는 공식 녹화에서 만나 보세요.")}</p>
 <p>${tr("Your notebook stays in this app or browser on this device. Some original posters and the official recordings need an internet connection.","연구 노트는 현재 기기의 앱 또는 브라우저에 저장됩니다. 원본 포스터와 공식 영상은 인터넷 연결이 필요할 수 있습니다.")}</p>
 <div class="publications">${link('https://neurips.cc/virtual/2025/loc/san-diego/papers.html',tr("Papers","논문 프로그램"))}${link('https://neurips.cc/virtual/2025/loc/san-diego/events/oral',tr("Oral presentations","구두 발표"))}${link('https://www.visitsandiego.com/building-map',tr("Floor plans","SDCC 도면"))}${link(tr('./credits.html','./credits.ko.html'),tr("Credits and sources","제작 정보"))}</div></details>
 </div></div>`
}
