import { useLayoutEffect, useRef, useState } from 'react';
import { FaArrowLeft, FaRocket } from 'react-icons/fa';
import './ProjectDialog.css';

export default function ProjectDialog({ title, origin, onClose, onHome, children }) {
  const dialogRef = useRef(null);
  const animationRef = useRef(null);
  const [closing, setClosing] = useState(false);

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialog.showModal();
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const start = origin ? {
        transform: `translate(${origin.x}px, ${origin.y}px) scale(${origin.width / dialog.clientWidth}, ${origin.height / dialog.clientHeight})`,
        borderRadius: '32px', opacity: 0.6,
      } : { transform: 'scale(0.94)', opacity: 0 };
      animationRef.current = dialog.animate([start, { transform: 'none', borderRadius: '0', opacity: 1 }], { duration: 440, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
    }
    return () => {
      animationRef.current?.cancel();
      dialog.close();
      document.body.style.overflow = previousOverflow;
    };
  }, [origin]);

  const close = () => {
    if (closing) return;
    setClosing(true);
    animationRef.current?.cancel();
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      dialogRef.current.close();
      return;
    }
    const animation = dialogRef.current.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(0.96)' }], { duration: 180, easing: 'ease-in', fill: 'forwards' });
    animationRef.current = animation;
    animation.finished.then(() => dialogRef.current?.close()).catch(() => {});
  };

  return (
    <dialog ref={dialogRef} className="project-dialog" aria-label={`Detalhes: ${title}`} onCancel={(event) => { if (event.cancelable) { event.preventDefault(); close(); } }} onClose={() => { if (!dialogRef.current?.open) onClose(); }}>
      <div className="project-dialog__toolbar">
        <button autoFocus onClick={close} disabled={closing}><FaArrowLeft /> Voltar</button>
        <button className="project-dialog__brand" onClick={onHome} aria-label="Conecta Pesquisa — voltar ao início"><FaRocket aria-hidden="true" /> Conecta Pesquisa <span className="project-dialog__context">/ Detalhes do projeto</span></button>
      </div>
      <div className="project-dialog__content">{children}</div>
    </dialog>
  );
}
