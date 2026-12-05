/**
 * File: PhotoCropper.jsx
 * Fungsi: Menampilkan dialog crop foto profil (geser, zoom, lalu potong persegi) sebelum foto disimpan.
 * Pembuat: Tim PBLIF03_MA03 (Jesina Holyblesty Simatupang dan Vivian Sarah Diva Alisianoi)
 */

import React, { useEffect, useRef, useState } from "react";

const VIEWPORT = 280; // Ukuran area crop di layar (px)
const OUTPUT = 256; // Ukuran foto hasil crop (px)
const MIN_ZOOM = 1;
const MAX_ZOOM = 3;
const KEY_STEP = 10;

// Membatasi geseran agar foto selalu menutupi seluruh area crop
const clampOffset = (offset, zoom, size) => {
    if (!size) return { x: 0, y: 0 };

    const scale = (VIEWPORT / Math.min(size.w, size.h)) * zoom;
    const maxX = Math.max(0, (size.w * scale - VIEWPORT) / 2);
    const maxY = Math.max(0, (size.h * scale - VIEWPORT) / 2);

    return {
        x: Math.min(maxX, Math.max(-maxX, offset.x)),
        y: Math.min(maxY, Math.max(-maxY, offset.y)),
    };
};

export default function PhotoCropper({ file, onConfirm, onCancel }) {
    const [src, setSrc] = useState("");
    const [size, setSize] = useState(null); // { w, h } ukuran asli foto
    const [zoom, setZoom] = useState(MIN_ZOOM);
    const [offset, setOffset] = useState({ x: 0, y: 0 });
    const [error, setError] = useState("");

    const imgRef = useRef(null);
    const viewportRef = useRef(null);
    const dragRef = useRef(null);

    const baseScale = size ? VIEWPORT / Math.min(size.w, size.h) : 1;
    const scale = baseScale * zoom;

    // Memuat foto yang dipilih
    useEffect(() => {
        const url = URL.createObjectURL(file);
        const image = new Image();

        image.onload = () =>
            setSize({ w: image.naturalWidth, h: image.naturalHeight });
        image.onerror = () => setError("File bukan gambar yang valid.");
        image.src = url;
        setSrc(url);

        return () => URL.revokeObjectURL(url);
    }, [file]);

    // Pastikan posisi tetap valid setiap zoom berubah
    useEffect(() => {
        setOffset((previous) => clampOffset(previous, zoom, size));
    }, [zoom, size]);

    // Tombol Escape menutup dialog
    useEffect(() => {
        const handleEscape = (event) => {
            if (event.key === "Escape") onCancel();
        };

        document.addEventListener("keydown", handleEscape);

        return () => document.removeEventListener("keydown", handleEscape);
    }, [onCancel]);

    // Zoom dengan scroll mouse (listener non-pasif agar halaman di belakang tidak ikut bergulir)
    useEffect(() => {
        const viewport = viewportRef.current;

        if (!viewport) return undefined;

        const handleWheel = (event) => {
            event.preventDefault();
            setZoom((previous) =>
                Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, previous - event.deltaY * 0.002))
            );
        };

        viewport.addEventListener("wheel", handleWheel, { passive: false });

        return () => viewport.removeEventListener("wheel", handleWheel);
    }, []);

    const handlePointerDown = (event) => {
        if (!size) return;

        event.currentTarget.setPointerCapture(event.pointerId);
        dragRef.current = {
            startX: event.clientX,
            startY: event.clientY,
            originX: offset.x,
            originY: offset.y,
        };
    };

    const handlePointerMove = (event) => {
        const drag = dragRef.current;

        if (!drag) return;

        setOffset(
            clampOffset(
                {
                    x: drag.originX + (event.clientX - drag.startX),
                    y: drag.originY + (event.clientY - drag.startY),
                },
                zoom,
                size
            )
        );
    };

    const handlePointerEnd = () => {
        dragRef.current = null;
    };

    // Geser dengan tombol panah untuk pengguna keyboard
    const handleKeyDown = (event) => {
        const moves = {
            ArrowLeft: { x: -KEY_STEP, y: 0 },
            ArrowRight: { x: KEY_STEP, y: 0 },
            ArrowUp: { x: 0, y: -KEY_STEP },
            ArrowDown: { x: 0, y: KEY_STEP },
        };
        const move = moves[event.key];

        if (!move) return;

        event.preventDefault();
        setOffset((previous) =>
            clampOffset({ x: previous.x + move.x, y: previous.y + move.y }, zoom, size)
        );
    };

    // Memotong area yang terlihat menjadi foto persegi
    const handleConfirm = () => {
        if (!size || !imgRef.current) return;

        const canvas = document.createElement("canvas");
        const context = canvas.getContext("2d");

        canvas.width = OUTPUT;
        canvas.height = OUTPUT;

        // Latar putih untuk PNG transparan
        context.fillStyle = "#FFFFFF";
        context.fillRect(0, 0, OUTPUT, OUTPUT);

        const left = VIEWPORT / 2 + offset.x - (size.w * scale) / 2;
        const top = VIEWPORT / 2 + offset.y - (size.h * scale) / 2;

        context.drawImage(
            imgRef.current,
            -left / scale,
            -top / scale,
            VIEWPORT / scale,
            VIEWPORT / scale,
            0,
            0,
            OUTPUT,
            OUTPUT
        );

        onConfirm(canvas.toDataURL("image/jpeg", 0.85));
    };

    return (
        <div
            className="cropper-backdrop"
            role="dialog"
            aria-modal="true"
            aria-labelledby="cropper-title"
        >
            <div className="cropper-dialog">
                <h3 id="cropper-title">Atur Foto Profil</h3>
                <p className="cropper-hint">
                    Geser foto untuk mengatur posisi, lalu atur zoom. Bagian di
                    dalam lingkaran yang akan dipakai.
                </p>

                <div
                    ref={viewportRef}
                    className="cropper-viewport"
                    style={{ width: VIEWPORT, height: VIEWPORT }}
                    tabIndex={0}
                    aria-label="Area crop foto. Gunakan tombol panah untuk menggeser."
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerEnd}
                    onPointerCancel={handlePointerEnd}
                    onKeyDown={handleKeyDown}
                    data-testid="cropper-viewport"
                >
                    {size && (
                        <img
                            ref={imgRef}
                            src={src}
                            alt=""
                            draggable={false}
                            className="cropper-img"
                            style={{
                                width: size.w * scale,
                                height: size.h * scale,
                                left: VIEWPORT / 2 + offset.x - (size.w * scale) / 2,
                                top: VIEWPORT / 2 + offset.y - (size.h * scale) / 2,
                            }}
                        />
                    )}
                    {!size && !error && <span className="cropper-loading">Memuat foto...</span>}
                    <div className="cropper-mask" aria-hidden="true" />
                </div>

                {error && (
                    <p className="profile-field-error" role="alert" style={{ marginTop: 12 }}>
                        {error}
                    </p>
                )}

                <label className="cropper-zoom" htmlFor="cropper-zoom">
                    <span>Zoom</span>
                    <input
                        id="cropper-zoom"
                        type="range"
                        min={MIN_ZOOM}
                        max={MAX_ZOOM}
                        step="0.01"
                        value={zoom}
                        disabled={!size}
                        onChange={(event) => setZoom(Number(event.target.value))}
                    />
                </label>

                <div className="cropper-actions">
                    <button type="button" className="btn-cancel" onClick={onCancel}>
                        Batal
                    </button>
                    <button
                        type="button"
                        className="btn-submit-gold"
                        onClick={handleConfirm}
                        disabled={!size}
                    >
                        Gunakan Foto
                    </button>
                </div>
            </div>
        </div>
    );
}
