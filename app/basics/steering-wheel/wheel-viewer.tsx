'use client';

import { useEffect, useRef, useState } from 'react';
import type { PointerEvent } from 'react';
import { Arrow } from '../../site-header';
import { wheelControls, type WheelControl } from './controls';
import type { WheelScene } from './wheel-scene';

export function WheelViewer({ hasModel }: { hasModel: boolean }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<WheelScene>(null);
  const drag = useRef<{ id: number; x: number; y: number }>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'unavailable'>('loading');
  const [schematic, setSchematic] = useState(false);
  const [active, setActive] = useState<WheelControl | null>(null);

  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas) return;

    const controller = new AbortController();
    const lost = () => setStatus('unavailable');
    const restored = () => { if (sceneRef.current) setStatus('ready'); };
    canvas.addEventListener('webglcontextlost', lost);
    canvas.addEventListener('webglcontextrestored', restored);

    import('./wheel-scene').then(async ({ mountWheel }) => {
      if (controller.signal.aborted) return;
      const viewer = await mountWheel(stage, canvas, controller.signal, hasModel);
      if (controller.signal.aborted) {
        viewer?.dispose();
        return;
      }
      sceneRef.current = viewer;
      setSchematic(Boolean(viewer?.schematic));
      setStatus(viewer ? 'ready' : 'unavailable');
    }).catch(() => {
      if (!controller.signal.aborted) setStatus('unavailable');
    });

    return () => {
      controller.abort();
      canvas.removeEventListener('webglcontextlost', lost);
      canvas.removeEventListener('webglcontextrestored', restored);
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, [hasModel]);

  useEffect(() => { sceneRef.current?.select(active?.id ?? null); }, [active, status]);

  useEffect(() => {
    if (!active) return;
    const dismiss = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setActive(null);
    };
    window.addEventListener('keydown', dismiss);
    return () => window.removeEventListener('keydown', dismiss);
  }, [active]);

  function startDrag(event: PointerEvent<HTMLDivElement>) {
    if (status !== 'ready' || event.button !== 0 || !event.isPrimary || (event.target as Element).closest('button')) return;
    sceneRef.current?.pauseFollow();
    setActive(null);
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
    event.currentTarget.setPointerCapture(event.pointerId);
    event.currentTarget.dataset.dragging = 'true';
  }

  function movePointer(event: PointerEvent<HTMLDivElement>) {
    const pointer = drag.current;
    const scene = sceneRef.current;
    if (!scene || status !== 'ready') return;
    if (pointer) {
      if (pointer.id !== event.pointerId) return;
      scene.rotate(event.clientX - pointer.x, event.clientY - pointer.y);
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      return;
    }

    if (event.pointerType !== 'mouse' || (event.target as Element).closest('button')) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    scene.follow(
      ((event.clientX - bounds.left) / bounds.width) * 2 - 1,
      ((event.clientY - bounds.top) / bounds.height) * 2 - 1,
    );
  }

  function endDrag(event: PointerEvent<HTMLDivElement>) {
    if (drag.current?.id !== event.pointerId) return;
    drag.current = null;
    delete event.currentTarget.dataset.dragging;
  }

  function showControl(control: WheelControl) {
    sceneRef.current?.pauseFollow();
    setActive(control);
  }

  return (
    <>
      <div className="wheel-view" onPointerLeave={event => {
        if (event.pointerType === 'mouse' && !drag.current) sceneRef.current?.follow(0, 0);
      }}>
        <div
          className="wheel-stage"
          ref={stageRef}
          data-state={status}
          onPointerDown={startDrag}
          onPointerMove={movePointer}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onLostPointerCapture={endDrag}
        >
          <canvas ref={canvasRef} aria-hidden="true" />
          <div className="wheel-hotspots" aria-label="ปุ่มบนพวงมาลัย" role="group" hidden={status !== 'ready'}>
            {wheelControls.map(control => (
              <button
                type="button"
                className="wheel-hotspot"
                data-control={control.id}
                key={control.id}
                aria-label={control.label + ' ' + control.name}
                aria-controls="wheel-tooltip"
                aria-describedby={'w11-description-' + control.id}
                aria-expanded={active?.id === control.id}
                onFocus={() => showControl(control)}
                onClick={() => showControl(control)}
                onPointerEnter={event => {
                  if (event.pointerType === 'mouse' && !drag.current) showControl(control);
                }}
              />
            ))}
          </div>
          {status !== 'ready' && (
            <p className="wheel-stage-message" role="status">
              {status === 'loading' ? 'กำลังโหลดโมเดล 3D…' : 'เปิดภาพ 3D ไม่สำเร็จ ดูปุ่มทั้ง 25 รายการด้านล่างได้'}
            </p>
          )}
        </div>

        <div className="wheel-tooltip" id="wheel-tooltip" role="tooltip" hidden={!active || status !== 'ready'} onPointerEnter={() => sceneRef.current?.pauseFollow()}>
          {active && <>
            <strong><span lang="en">{active.label}</span> {active.name}</strong>
            <p>{active.description}</p>
          </>}
        </div>
      </div>

      {status === 'ready' && (
        <div className="shell wheel-actions">
          <p>{schematic && <strong>แบบจำลองเพื่อการเรียนรู้ · ตำแหน่งโดยประมาณ<br /></strong>}<span className="wheel-follow-hint">เลื่อนเมาส์เพื่อเอียง </span>ลากเพื่อหมุน ชี้หรือแตะปุ่มเพื่อดูหน้าที่</p>
          <div className="wheel-view-controls" role="group" aria-label="ปรับมุมพวงมาลัย">
            <button type="button" aria-label="หมุนพวงมาลัยไปทางซ้าย" onClick={() => sceneRef.current?.rotate(-35, 0)}>
              <Arrow direction="left" />
            </button>
            <button type="button" onClick={() => { setActive(null); sceneRef.current?.reset(); }}>มุมเดิม</button>
            <button type="button" aria-label="หมุนพวงมาลัยไปทางขวา" onClick={() => sceneRef.current?.rotate(35, 0)}>
              <Arrow />
            </button>
          </div>
        </div>
      )}

      <details className="shell wheel-directory" open={status === 'unavailable'}>
        <summary>รายการปุ่มและตัวควบคุม</summary>
        <dl>
          {wheelControls.map(control => (
            <div key={control.id}>
              <dt><span lang="en">{control.label}</span> {control.name}</dt>
              <dd id={'w11-description-' + control.id}>{control.description}</dd>
            </div>
          ))}
        </dl>
      </details>
      <noscript><style>{'.wheel-view, .wheel-actions { display: none; }'}</style></noscript>
    </>
  );
}
