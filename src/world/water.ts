import {
  Matrix4, Mesh, PerspectiveCamera, PlaneGeometry, Quaternion, Scene, ShaderMaterial,
  Texture, Vector3, WebGLRenderer, WebGLRenderTarget,
} from 'three'
import type { Light } from './light'
import fragmentShader from './water.frag?raw'

const down = new Vector3(1, -1, 1)

// One overscanned mirror for both eyes. The water surface is projected separately for
// each eye, and each fragment samples the mirror in world space rather than screen space.
export class Water {
  private readonly mirror = new PerspectiveCamera()
  private readonly rotation = new Quaternion()
  private readonly target = new Vector3()
  private readonly matrix = new Matrix4()
  private readonly reflection = new WebGLRenderTarget(1, 1)
  readonly surface: Mesh

  constructor(light: Light, noise: Texture) {
    this.surface = new Mesh(new PlaneGeometry(880, 880).rotateX(-Math.PI / 2), new ShaderMaterial({
      uniforms: {
        ...light,
        uMirror: { value: this.reflection.texture },
        uMatrix: { value: this.matrix },
        uNoise: { value: noise },
      },
      vertexShader: `
        varying vec3 vPosition;
        varying vec4 vMirror;
        uniform mat4 uMatrix;
        void main() {
          vPosition = position;
          vMirror = uMatrix * vec4(vPosition, 1.0);
          gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader,
    }))
    this.surface.renderOrder = 2
  }

  resize(width: number, height: number, immersive: boolean) {
    const scale = Math.min(1, 1500 / Math.max(width, height))
    const textureWidth = immersive ? 1280 : Math.round(width * scale)
    const textureHeight = immersive ? 1280 : Math.round(height * scale)
    this.reflection.setSize(textureWidth, textureHeight)
    this.mirror.aspect = textureWidth / textureHeight
  }

  reflect(renderer: WebGLRenderer, scene: Scene, camera: PerspectiveCamera) {
    const mirror = this.mirror
    camera.getWorldQuaternion(this.rotation)
    camera.getWorldPosition(mirror.position).multiply(down)
    mirror.up.set(0, 1, 0).applyQuaternion(this.rotation).multiply(down).negate()
    this.target.set(0, 0, -1).applyQuaternion(this.rotation).multiply(down).add(mirror.position)
    mirror.lookAt(this.target)
    mirror.fov = renderer.xr.isPresenting ? 126 : camera.fov + 10
    mirror.near = 0.06
    mirror.far = camera.far
    mirror.updateProjectionMatrix()
    mirror.updateMatrixWorld()
    this.matrix.multiplyMatrices(mirror.projectionMatrix, mirror.matrixWorldInverse)

    const previous = renderer.getRenderTarget()
    const xrEnabled = renderer.xr.enabled
    this.surface.visible = false
    renderer.xr.enabled = false
    try {
      renderer.setRenderTarget(this.reflection)
      renderer.render(scene, mirror)
    } finally {
      renderer.setRenderTarget(previous)
      this.surface.visible = true
      renderer.xr.enabled = xrEnabled
    }
  }
}
