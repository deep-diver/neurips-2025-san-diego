"""Synthesize a periodic 3D wind-wave slope field in metres and seconds.

The render shader combines two incommensurate copies of this field with
longer explicit gravity waves. Derivatives are precomputed in Fourier space
and quantized as RG8. This is numeric geometry data, independent of the
Sky or water colour. Only NumPy is needed to rebuild it.
"""
from pathlib import Path
import numpy as np

def normal_field(size=192,frames=96,seconds=4.8,length=12.36):
    rng=np.random.default_rng(1559269)
    f=2*np.pi*np.fft.fftfreq(size,d=length/size)
    x,y=np.meshgrid(f,f)
    k=np.maximum(.0001,np.hypot(x,y))
    # Directional Phillips-like spectrum with a capillary cutoff.
    along=(.619*x+.7854*y)/k
    angular=(.063+np.abs(along)**3.4)*np.where(along<0,.176,1)
    power=np.exp(-(3.62/k)**2-(k/38.67)**2)*angular/k**4
    z=(rng.normal(size=k.shape)+1j*rng.normal(size=k.shape))*np.sqrt(power)*1j
    z[0,0]=0;z[size//2]=0;z[:,size//2]=0
    # Quantize phase velocity to integer cycles to make the loop seamless.
    omega=np.round(np.sqrt(9.81*k+.0000741*k**3)*seconds/(2*np.pi))
    derivatives=np.array([x*z,y*z])
    def sample(t):
        return np.fft.ifft2(derivatives*np.exp(-2j*np.pi*omega*t/frames)).real
    norm=1/np.std([sample(t) for t in range(12)])
    a=np.stack([sample(t)*norm for t in range(frames+1)]).astype(np.float32)
    assert np.allclose(a[-1],a[0],atol=1e-5)
    assert np.mean(np.square(a[1:]-a[:-1]))<.59
    a=a[:-1].transpose(0,2,3,1)
    print('RG array',a.shape,'RMS',a.std(axis=(0,1,2)),'max',a.max())
    return np.clip(np.rint(127.5+35.29*a),0,255).astype('uint8')

if __name__=='__main__':
    out=Path('static/marina/spectrum.bin')
    out.parent.mkdir(exist_ok=True,parents=True)
    normal_field().tofile(out)
