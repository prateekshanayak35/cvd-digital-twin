import { useEffect, useRef } from 'react'
import { startHeartAnimation } from './heartAnimation.js'
import './Intro.css'

export default function Intro({ onDone }) {
  const canvasRef = useRef(null)

  useEffect(() => {
    const stop = startHeartAnimation(canvasRef.current, { onFinish: onDone })
    return stop
  }, [onDone])

  return (
    <div className="intro">
      <canvas ref={canvasRef} />

      <div className="intro-title">
        <h1>Cardiovascular Digital Twin</h1>
        <p>AI-powered risk simulation and decision support</p>
      </div>

      <button type="button" className="intro-skip" onClick={onDone}>
        Skip
      </button>
    </div>
  )
}