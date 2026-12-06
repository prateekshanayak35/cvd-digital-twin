import { useEffect, useRef } from 'react'
import { startStillHeart } from './heartAnimation.js'

export default function MiniHeart() {
  const canvasRef = useRef(null)

  useEffect(() => startStillHeart(canvasRef.current), [])

  return <canvas ref={canvasRef} className="mini-heart" aria-hidden="true" />
}
