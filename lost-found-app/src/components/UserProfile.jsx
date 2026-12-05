/**
 * File: UserProfile.jsx
 * Fungsi: Menampilkan dan mengubah data diri Civitas Kampus pada halaman Profil Saya.
 * Pembuat: Tim PBLIF03_MA03 (Jesina Holyblesty Simatupang dan Vivian Sarah Diva Alisianoi)
 */

import React, { useRef, useState } from "react";
import PhotoCropper from "./PhotoCropper";
import {
    CITIZENSHIP_OPTIONS,
    GENDER_OPTIONS,
    RELIGION_OPTIONS,
    getInitials,
    getProfileProgress,
    validatePhotoFile,
    validateProfile,
} from "../utils/akun";

// Susunan kolom mengikuti data diri pada form registrasi
const SECTIONS = [
    {
        number: "01",
        title: "Data Pribadi",
        description: "Identitas dasar yang dipakai pada borang laporan.",
        fields: [
            { key: "namaLengkap", label: "Nama Lengkap", placeholder: "Masukkan nama lengkap", full: true },
            { key: "jenisKelamin", label: "Jenis Kelamin", type: "select", options: GENDER_OPTIONS },
            { key: "kewarganegaraan", label: "Kewarganegaraan", type: "select", options: CITIZENSHIP_OPTIONS },
            { key: "tempatLahir", label: "Tempat Lahir", placeholder: "Contoh: Batam" },
            { key: "tanggalLahir", label: "Tanggal Lahir", type: "date" },
            { key: "agama", label: "Agama", type: "select", options: RELIGION_OPTIONS },
            { key: "alamat", label: "Alamat", type: "textarea", placeholder: "Masukkan alamat lengkap", full: true },
        ],
    },
    {
        number: "02",
        title: "Identitas dan Instansi",
        description: "Isi NIM atau NIK (salah satu wajib), serta asal instansi atau jurusan.",
        fields: [
            { key: "nim", label: "NIM", placeholder: "Masukkan NIM", inputMode: "numeric", eitherOf: "nik" },
            { key: "nik", label: "NIK", placeholder: "16 digit NIK", inputMode: "numeric", maxLength: 16, eitherOf: "nim" },
            { key: "instansi", label: "Instansi / Jurusan", placeholder: "Contoh: Teknik Informatika", full: true },
        ],
    },
    {
        number: "03",
        title: "Kontak",
        description: "Kontak ini hanya dapat dilihat oleh Pamdal yang berwenang.",
        fields: [
            { key: "email", label: "Email", type: "email", placeholder: "nama@email.com" },
            { key: "telepon", label: "Nomor HP", type: "tel", placeholder: "Contoh: 081234567890", inputMode: "tel" },
        ],
    },
];

const formatDate = (value) => {
    if (!value) return "";

    const date = new Date(`${value}T00:00:00`);

    return Number.isNaN(date.getTime())
        ? value
        : date.toLocaleDateString("id-ID", {
            day: "numeric",
            month: "long",
            year: "numeric",
        });
};

export default function UserProfile({ profile, onSave, startInEdit = false }) {
    const [isEditing, setIsEditing] = useState(startInEdit);
    const [form, setForm] = useState(profile);
    const [errors, setErrors] = useState({});
    const [message, setMessage] = useState("");
    const photoInputRef = useRef(null);
    const [cropFile, setCropFile] = useState(null);

    const progress = getProfileProgress(profile);

    const handleStartEdit = () => {
        setForm(profile);
        setErrors({});
        setMessage("");
        setIsEditing(true);
    };

    const handleCancel = () => {
        setForm(profile);
        setErrors({});
        setIsEditing(false);
    };

    const handleChange = (key, value) => {
        setForm((previous) => ({ ...previous, [key]: value }));

        // Hapus pesan error kolom yang sedang diperbaiki
        if (errors[key]) {
            setErrors((previous) => {
                const next = { ...previous };
                delete next[key];
                return next;
            });
        }
    };

    // Memilih foto profil baru, lalu membuka dialog crop
    const handlePhotoChange = (event) => {
        const file = event.target.files?.[0];

        // Reset agar file yang sama bisa dipilih ulang
        event.target.value = "";

        if (!file) return;

        const photoError = validatePhotoFile(file);

        if (photoError) {
            setErrors((previous) => ({ ...previous, foto: photoError }));
            return;
        }

        setErrors((previous) => {
            const next = { ...previous };
            delete next.foto;
            return next;
        });
        setCropFile(file);
    };

    // Menerima hasil crop dari dialog
    const handleCropConfirm = (photo) => {
        handleChange("foto", photo);
        setCropFile(null);
    };

    const handleSubmit = (event) => {
        event.preventDefault();

        const cleaned = Object.keys(form).reduce((result, key) => {
            result[key] = String(form[key] || "").trim();
            return result;
        }, {});

        const foundErrors = validateProfile(cleaned);

        if (Object.keys(foundErrors).length > 0) {
            setErrors(foundErrors);
            return;
        }

        try {
            onSave(cleaned);
            setErrors({});
            setIsEditing(false);
            setMessage("Profil berhasil diperbarui.");
        } catch (error) {
            setErrors({ form: error.message || "Profil gagal disimpan." });
        }
    };

    const renderInput = (field) => {
        const id = `profile-${field.key}`;
        const hasError = Boolean(errors[field.key]);
        const commonProps = {
            id,
            value: form[field.key] || "",
            onChange: (event) => handleChange(field.key, event.target.value),
            "aria-invalid": hasError,
            style: hasError ? { borderColor: "#DC2626" } : undefined,
        };

        if (field.type === "select") {
            return (
                <select {...commonProps} className="form-select">
                    <option value="">Pilih {field.label.toLowerCase()}</option>
                    {field.options.map((option) => (
                        <option key={option} value={option}>
                            {option}
                        </option>
                    ))}
                </select>
            );
        }

        if (field.type === "textarea") {
            return (
                <textarea
                    {...commonProps}
                    className="form-textarea"
                    placeholder={field.placeholder}
                    rows={3}
                />
            );
        }

        return (
            <input
                {...commonProps}
                className="form-input"
                type={field.type || "text"}
                placeholder={field.placeholder}
                inputMode={field.inputMode}
                maxLength={field.maxLength}
                max={field.type === "date" ? new Date().toISOString().slice(0, 10) : undefined}
            />
        );
    };

    const renderEditField = (field) => (
        <div
            key={field.key}
            className={`form-group${field.full ? " form-full" : ""}`}
            style={{ marginBottom: 0 }}
        >
            <label className="form-label" htmlFor={`profile-${field.key}`}>
                {field.label}{" "}
                {field.eitherOf ? (
                    <span style={{ color: "#64748B", fontWeight: 500 }}>
                        (isi salah satu)
                    </span>
                ) : (
                    <span>*</span>
                )}
            </label>
            {renderInput(field)}
            {errors[field.key] && (
                <p className="profile-field-error" role="alert">
                    {errors[field.key]}
                </p>
            )}
        </div>
    );

    const renderViewField = (field) => {
        const raw = profile[field.key];
        let display = field.type === "date" ? formatDate(raw) : raw;

        // NIM/NIK cukup salah satu: yang kosong ditampilkan "-" bila pasangannya terisi
        if (!display && field.eitherOf && profile[field.eitherOf]) {
            display = "-";
        }

        return (
            <div
                key={field.key}
                className={`profile-detail-item${field.full ? " form-full" : ""}`}
            >
                <dt>{field.label}</dt>
                <dd className={display ? "" : "is-empty"}>{display || "Belum diisi"}</dd>
            </div>
        );
    };

    return (
        <section className="profile-page">
            {cropFile && (
                <PhotoCropper
                    file={cropFile}
                    onConfirm={handleCropConfirm}
                    onCancel={() => setCropFile(null)}
                />
            )}

            <div className="user-catalog-header" style={{ marginBottom: "24px" }}>
                <h1>Profil Saya</h1>
                <p>
                    Data diri ini terisi otomatis pada borang laporan kehilangan
                    dan penemuan.
                </p>
            </div>

            <div className="report-card" style={{ maxWidth: "860px" }}>
                <header className="report-header" style={{ alignItems: "center" }}>
                    <div className="profile-avatar" aria-hidden="true">
                        {profile.foto ? (
                            <img src={profile.foto} alt="" />
                        ) : (
                            getInitials(profile.namaLengkap)
                        )}
                    </div>

                    <div style={{ flex: 1, minWidth: 0 }}>
                        <h2 className="report-form-header-title">
                            {profile.namaLengkap || "Civitas Kampus"}
                        </h2>
                        <p className="report-form-header-desc">
                            {[profile.nim && `NIM ${profile.nim}`, profile.instansi]
                                .filter(Boolean)
                                .join(" • ") || "Lengkapi data diri kamu"}
                        </p>

                        <div
                            className="profile-progress"
                            role="progressbar"
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-valuenow={progress.percent}
                            aria-label="Kelengkapan profil"
                        >
                            <div
                                className="profile-progress__bar"
                                style={{ width: `${progress.percent}%` }}
                            />
                        </div>
                        <p className="profile-progress__label">
                            {progress.filled} dari {progress.total} data terisi
                        </p>
                    </div>

                    {!isEditing && (
                        <button
                            type="button"
                            className="btn-submit-gold"
                            onClick={handleStartEdit}
                        >
                            Ubah Profil
                        </button>
                    )}
                </header>

                <div className="report-form-body">
                    {message && !isEditing && (
                        <div
                            className="report-notice"
                            role="status"
                            style={{ marginTop: 0, marginBottom: "20px" }}
                        >
                            <strong>{message}</strong>
                        </div>
                    )}

                    {!isEditing && progress.filled < progress.total && (
                        <div
                            className="report-notice"
                            style={{ marginTop: 0, marginBottom: "20px" }}
                        >
                            <strong>Profil belum lengkap</strong>
                            <p>
                                Lengkapi semua data agar borang laporan dapat terisi
                                otomatis.
                            </p>
                        </div>
                    )}

                    {isEditing ? (
                        <form onSubmit={handleSubmit} noValidate>
                            {errors.form && (
                                <div className="report-error" role="alert" style={{ marginTop: 0 }}>
                                    {errors.form}
                                </div>
                            )}

                            {Object.keys(errors).filter((key) => key !== "form" && key !== "foto").length > 0 && (
                                <div className="report-error" role="alert" style={{ marginTop: 0 }}>
                                    Periksa kembali kolom yang ditandai sebelum menyimpan.
                                </div>
                            )}

                            <div className="profile-photo-editor">
                                <div
                                    className="profile-avatar profile-avatar--large"
                                    aria-hidden="true"
                                >
                                    {form.foto ? (
                                        <img src={form.foto} alt="" />
                                    ) : (
                                        getInitials(form.namaLengkap)
                                    )}
                                </div>

                                <div>
                                    <p className="profile-photo-editor__title">Foto Profil</p>
                                    <p className="profile-photo-editor__note">
                                        JPG, PNG, atau WebP, maksimal 5 MB. Setelah memilih
                                        foto, kamu bisa mengatur posisi dan zoom sebelum
                                        menyimpannya.
                                    </p>

                                    <input
                                        ref={photoInputRef}
                                        type="file"
                                        accept="image/jpeg,image/png,image/webp"
                                        onChange={handlePhotoChange}
                                        hidden
                                        data-testid="profile-photo-input"
                                    />

                                    <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                                        <button
                                            type="button"
                                            className="btn-cancel"
                                            onClick={() => photoInputRef.current?.click()}
                                        >
                                            {form.foto ? "Ganti Foto" : "Pilih Foto"}
                                        </button>

                                        {form.foto && (
                                            <button
                                                type="button"
                                                className="btn-cancel"
                                                onClick={() => handleChange("foto", "")}
                                            >
                                                Hapus Foto
                                            </button>
                                        )}
                                    </div>

                                    {errors.foto && (
                                        <p className="profile-field-error" role="alert" style={{ marginTop: "8px" }}>
                                            {errors.foto}
                                        </p>
                                    )}
                                </div>
                            </div>

                            {SECTIONS.map((section) => (
                                <React.Fragment key={section.number}>
                                    <div className="form-section-heading">
                                        <div className="section-number">{section.number}</div>
                                        <div>
                                            <h3>{section.title}</h3>
                                            <p>{section.description}</p>
                                        </div>
                                    </div>
                                    <div className="form-grid">
                                        {section.fields.map(renderEditField)}
                                    </div>
                                </React.Fragment>
                            ))}

                            <div className="report-form-actions">
                                <button type="button" className="btn-cancel" onClick={handleCancel}>
                                    Batal
                                </button>
                                <button type="submit" className="btn-submit-gold">
                                    Simpan Perubahan
                                </button>
                            </div>
                        </form>
                    ) : (
                        SECTIONS.map((section) => (
                            <React.Fragment key={section.number}>
                                <div className="form-section-heading">
                                    <div className="section-number">{section.number}</div>
                                    <div>
                                        <h3>{section.title}</h3>
                                        <p>{section.description}</p>
                                    </div>
                                </div>
                                <dl className="profile-detail-grid">
                                    {section.fields.map(renderViewField)}
                                </dl>
                            </React.Fragment>
                        ))
                    )}
                </div>
            </div>
        </section>
    );
}
