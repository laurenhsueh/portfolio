let answer

/** Whether this browser can draw the sky. If not, the Garden shows its projects as a list. */
export function canDraw3D() {
  if (answer === undefined) {
    try {
      const gl = document.createElement('canvas').getContext('webgl2')
      answer = Boolean(gl)
      gl?.getExtension('WEBGL_lose_context')?.loseContext()
    } catch {
      answer = false
    }
  }
  return answer
}
