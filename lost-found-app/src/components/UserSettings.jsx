/**
 * File: UserSettings.jsx
 * Fungsi: Menampilkan pengaturan tampilan, notifikasi, keamanan akun, serta privasi data pengguna.
 * Pembuat: Tim PBLIF03_MA03 (Jesina Holyblesty Simatupang dan Vivian Sarah Diva Alisianoi)
 */

import React, { useState } from "react";
import {
    clearIdentityData,
    hasIdentityData,
    validatePasswordChange,
} from "../utils/akun";

const EMPTY_PASSWORD_FORM = { lama: "", baru: "", konfirmasi: "" };

// Satu baris pengaturan dengan saklar
function ToggleRow({ id, title, description, checked, onChange }) {
    return (
        <div className="settings-row">
            <div className="settings-row__text">
                <label htmlFor={id} className="settings-row__title">
                    {title}
                </label>
                <p className="settings-row__desc">{description}</p>
            </div>
            <button
                id={id}
                type="button"
                role="switch"
                aria-checked={checked}
                className={`toggle-switch${checked ? " is-on" : ""}`}
                onClick={() => onChange(!checked)}
            >
                <span className="toggle-switch__thumb" />
            </button>
        </div>
    );
}

// Kartu pembungkus tiap kelompok pengaturan
function SettingsCard({ title, description, children }) {
    return (
        <section className="report-card settings-card" style={{ maxWidth: "860px" }}>
            <div className="settings-card__head">
                <h2>{title}</h2>
                <p>{description}</p>
            </div>
            <div className="settings-card__body">{children}</div>
        </section>
    );
}

export default function UserSettings({ settings, onChangeSettings, onChangePassword }) {
    const [passwordForm, setPasswordForm] = useState(EMPTY_PASSWORD_FORM);
    const [passwordErrors, setPasswordErrors] = useState({});
    const [passwordStatus, setPasswordStatus] = useState(null); // { type, text }
    const [showPassword, setShowPassword] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    const [identityExists, setIdentityExists] = useState(hasIdentityData);
    const [privacyStatus, setPrivacyStatus] = useState(null);

    const updateSetting = (key, value) => {
        onChangeSettings({ ...settings, [key]: value });
    };

    const handlePasswordChange = (key, value) => {
        setPasswordForm((previous) => ({ ...previous, [key]: value }));
        setPasswordStatus(null);

        if (passwordErrors[key]) {
            setPasswordErrors((previous) => {
                const next = { ...previous };
                delete next[key];
                return next;
            });
        }
    };

    const handlePasswordSubmit = async (event) => {
        event.preventDefault();

        const foundErrors = validatePasswordChange(passwordForm);

        if (Object.keys(foundErrors).length > 0) {
            setPasswordErrors(foundErrors);
            return;
        }

        setSubmitting(true);
        setPasswordStatus(null);

        try {
            await onChangePassword({
                kataSandiLama: passwordForm.lama,
                kataSandiBaru: passwordForm.baru,
            });

            setPasswordForm(EMPTY_PASSWORD_FORM);
            setPasswordErrors({});
            setPasswordStatus({
                type: "success",
                text: "Kata sandi berhasil diubah.",
            });
        } catch (error) {
            setPasswordStatus({
                type: "error",
                text: error.message || "Kata sandi gagal diubah.",
            });
        } finally {
            setSubmitting(false);
        }
    };

    const handleClearIdentity = () => {
        const confirmed = window.confirm(
            "Hapus data identitas yang tersimpan di browser ini? Kamu perlu mengisi ulang identitas saat membuat laporan berikutnya."
        );

        if (!confirmed) return;

        try {
            clearIdentityData();
            setIdentityExists(false);
            setPrivacyStatus({
                type: "success",
                text: "Data identitas formulir berhasil dihapus dari browser ini.",
            });
        } catch (error) {
            setPrivacyStatus({
                type: "error",
                text: error.message || "Data identitas gagal dihapus.",
            });
        }
    };

    const renderPasswordField = (key, label, autoComplete) => (
        <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label" htmlFor={`password-${key}`}>
                {label} <span>*</span>
            </label>
            <input
                id={`password-${key}`}
                className="form-input"
                type={showPassword ? "text" : "password"}
                autoComplete={autoComplete}
                value={passwordForm[key]}
                onChange={(event) => handlePasswordChange(key, event.target.value)}
                aria-invalid={Boolean(passwordErrors[key])}
                style={passwordErrors[key] ? { borderColor: "#DC2626" } : undefined}
            />
            {passwordErrors[key] && (
                <p className="profile-field-error" role="alert">
                    {passwordErrors[key]}
                </p>
            )}
        </div>
    );

    return (
        <section className="settings-page">
            <div className="user-catalog-header" style={{ marginBottom: "24px" }}>
                <h1>Pengaturan</h1>
                <p>Atur tampilan, notifikasi, keamanan akun, dan data tersimpan.</p>
            </div>

            <div className="settings-stack">
                <SettingsCard
                    title="Tampilan"
                    description="Sesuaikan tampilan portal pengguna."
                >
                    <ToggleRow
                        id="setting-sidebar"
                        title="Sidebar tertutup saat halaman dibuka"
                        description="Sidebar ditampilkan ringkas (hanya ikon) setiap kali portal dibuka."
                        checked={settings.sidebarCollapsed}
                        onChange={(value) => updateSetting("sidebarCollapsed", value)}
                    />
                </SettingsCard>

                <SettingsCard
                    title="Notifikasi"
                    description="Pilih pemberitahuan yang ingin kamu terima."
                >
                    <ToggleRow
                        id="setting-notif-status"
                        title="Perubahan status laporan"
                        description="Pemberitahuan saat laporan berubah menjadi Dipublikasikan atau Dikembalikan."
                        checked={settings.notifStatusLaporan}
                        onChange={(value) => updateSetting("notifStatusLaporan", value)}
                    />
                    <ToggleRow
                        id="setting-notif-serah"
                        title="Pengingat serah barang temuan"
                        description="Pengingat untuk menyerahkan barang temuan ke Pos Pamdal selama laporan berstatus Menunggu Penerimaan Barang."
                        checked={settings.notifPengingatSerah}
                        onChange={(value) => updateSetting("notifPengingatSerah", value)}
                    />
                </SettingsCard>

                <SettingsCard
                    title="Keamanan Akun"
                    description="Ubah kata sandi akun kamu secara berkala."
                >
                    <form onSubmit={handlePasswordSubmit} noValidate>
                        {passwordStatus && (
                            <div
                                className={
                                    passwordStatus.type === "error"
                                        ? "report-error"
                                        : "report-notice"
                                }
                                role={passwordStatus.type === "error" ? "alert" : "status"}
                                style={{ marginTop: 0, marginBottom: "20px" }}
                            >
                                {passwordStatus.type === "error"
                                    ? passwordStatus.text
                                    : <strong>{passwordStatus.text}</strong>}
                            </div>
                        )}

                        <div className="form-grid">
                            <div className="form-full">
                                {renderPasswordField("lama", "Kata Sandi Saat Ini", "current-password")}
                            </div>
                            {renderPasswordField("baru", "Kata Sandi Baru", "new-password")}
                            {renderPasswordField("konfirmasi", "Konfirmasi Kata Sandi Baru", "new-password")}
                        </div>

                        <label className="report-confirmation" style={{ marginTop: "16px" }}>
                            <input
                                type="checkbox"
                                checked={showPassword}
                                onChange={(event) => setShowPassword(event.target.checked)}
                            />
                            <span>Tampilkan kata sandi</span>
                        </label>

                        <div className="report-form-actions">
                            <button
                                type="submit"
                                className="btn-submit-gold"
                                disabled={submitting}
                            >
                                {submitting ? "Menyimpan..." : "Ubah Kata Sandi"}
                            </button>
                        </div>
                    </form>
                </SettingsCard>

                <SettingsCard
                    title="Privasi dan Data"
                    description="Kelola data yang tersimpan di browser ini."
                >
                    {privacyStatus && (
                        <div
                            className={
                                privacyStatus.type === "error"
                                    ? "report-error"
                                    : "report-notice"
                            }
                            role={privacyStatus.type === "error" ? "alert" : "status"}
                            style={{ marginTop: 0, marginBottom: "20px" }}
                        >
                            {privacyStatus.type === "error"
                                ? privacyStatus.text
                                : <strong>{privacyStatus.text}</strong>}
                        </div>
                    )}

                    <div className="settings-row">
                        <div className="settings-row__text">
                            <p className="settings-row__title">Data identitas formulir</p>
                            <p className="settings-row__desc">
                                Browser menyimpan identitas dari laporan sebelumnya
                                (nama, nomor identitas, alamat, nomor telepon) agar kamu
                                tidak perlu mengisinya ulang.{" "}
                                {identityExists
                                    ? "Saat ini ada data yang tersimpan."
                                    : "Saat ini tidak ada data yang tersimpan."}
                            </p>
                        </div>
                        <button
                            type="button"
                            className="btn-cancel"
                            onClick={handleClearIdentity}
                            disabled={!identityExists}
                        >
                            Hapus Data
                        </button>
                    </div>
                </SettingsCard>
            </div>
        </section>
    );
}
