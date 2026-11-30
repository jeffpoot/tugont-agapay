"use client";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

export default function ReportPhoto({ src, alt = "Report photo", gallery, ...props }) {
    const dialog = useRef(null);
    const trigger = useRef(null);
    const [open, setOpen] = useState(false);
    const [index, setIndex] = useState(0);
    const [zoom, setZoom] = useState(false);
    const [failed, setFailed] = useState(false);
    const images = (gallery || [{ src, alt }]).filter(item => item.src);
    const current = images[index] || { src, alt };
    useEffect(() => {
        if (!open || !dialog.current) return;
        const el = dialog.current;
        if (!el.open) el.showModal();
        return () => { if (el.open) el.close(); };
    }, [open]);
    function show(event) {
        event.stopPropagation();
        setIndex(Math.max(0, images.findIndex(item => item.src === src)));
        setZoom(false); setFailed(false); setOpen(true);
    }
    function close() { setOpen(false); setZoom(false); trigger.current?.focus(); }
    function move(direction) {
        setIndex(i => (i + direction + images.length) % images.length);
        setZoom(false); setFailed(false);
    }
    return <>
        <img {...props} ref={trigger} src={src} alt={alt} role="button" tabIndex={0}
            aria-label={`View full photo: ${alt}`} aria-haspopup="dialog"
            className={`${props.className || ""} report-photo-expandable`}
            onClick={show} onKeyDown={event => {
                if (event.key === "Enter" || event.key === " ") { event.preventDefault(); show(event); }
            }} />
        {open && createPortal(<dialog ref={dialog} className="report-full-photo-viewer" aria-label="Full report photo"
            onCancel={event => { event.preventDefault(); event.stopPropagation(); close(); }}
            onClick={event => { event.stopPropagation(); if (event.target === event.currentTarget) close(); }}
            onKeyDown={event => {
                if (event.key === "ArrowLeft" && images.length > 1) { event.preventDefault(); move(-1); }
                if (event.key === "ArrowRight" && images.length > 1) { event.preventDefault(); move(1); }
            }}>
            <div className="report-full-photo-shell">
                <div className="report-full-photo-toolbar">
                    <h2>{current.alt || "Report photo"}</h2>
                    <div className="report-full-photo-controls">
                        {images.length > 1 && <>
                            <button type="button" onClick={() => move(-1)}>Previous</button>
                            <span>{index + 1} / {images.length}</span>
                            <button type="button" onClick={() => move(1)}>Next</button>
                        </>}
                        <button type="button" aria-pressed={zoom} onClick={() => setZoom(v => !v)}>{zoom ? "Fit to screen" : "Zoom in"}</button>
                        <button type="button" autoFocus onClick={close}>Close ×</button>
                    </div>
                </div>
                <div className={`report-full-photo-image ${zoom ? "is-zoomed" : ""}`}>
                    {failed ? <p>Unable to load this photo. Reopen the report to refresh its secure image link.</p> :
                        <img key={current.src} src={current.src} alt={current.alt || "Report photo"} draggable={false} onError={() => setFailed(true)} />}
                </div>
            </div>
        </dialog>, document.body)}
    </>;
}
