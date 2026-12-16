declare module 'n8ao' {
 import {Pass} from 'three/addons/postprocessing/Pass.js'
 import {Scene,PerspectiveCamera,WebGLRenderTarget} from 'three'
 export class N8AOPass extends Pass {
  constructor(scene:Scene,camera:PerspectiveCamera,w:number,h:number)
  scene:Scene
  beautyRenderTarget:WebGLRenderTarget
  autoDetectTransparency:boolean
  configuration:Record<string,unknown>
 }
}
