/**
 * File: UserSettings.jsx
 * Fungsi: Pengaturan tampilan, notifikasi, keamanan akun, dan privasi data Civitas.
 * Pembuat: Tim PBLIF03_MA03
 */

import React, { useState } from "react";
import {
    clearIdentityData,
    hasIdentityData,
} from "../utils/akun";

const EMPTY_PASSWORD_FORM = { lama: "", baru: "", konfirmasi: "" };

const pageStyles = `
.user-settings-modern {
    width: 100%;
    max-width: 980px;
    color: #111827;
}
.user-settings-modern .settings-intro {
    margin-bottom: 26px;
}
.user-settings-modern .settings-intro h1 {
    margin: 0 0 7px;
    color: #111827;
    font-size: clamp(25px, 3vw, 31px);
    font-weight: 800;
    letter-spacing: -0.7px;
}
.user-settings-modern .settings-intro p {
    margin: 0;
    color: #64748B;
    font-size: 14px;
    line-height: 1.6;
}
.user-settings-modern .settings-stack {
    display: grid;
    gap: 18px;
}
.user-settings-modern .settings-panel {
    overflow: hidden;
    background: #FFFFFF;
    border: 1px solid #E5E7EB;
    border-radius: 16px;
    box-shadow: 0 5px 18px rgba(15, 23, 42, 0.035);
}
.user-settings-modern .settings-panel__heading {
    padding: 21px 24px 17px;
    border-bottom: 1px solid #F1F5F9;
}
.user-settings-modern .settings-panel__title {
    display: flex;
    align-items: center;
    gap: 11px;
    margin: 0 0 5px;
    color: #111827;
    font-size: 16px;
    font-weight: 750;
}
.user-settings-modern .settings-icon {
    display: inline-flex;
    width: 34px;
    height: 34px;
    flex: 0 0 34px;
    align-items: center;
    justify-content: center;
    border-radius: 10px;
    background: #FFF7E0;
    color: #B77908;
    font-size: 16px;
}
.user-settings-modern .settings-panel__description {
    margin: 0 0 0 45px;
    color: #64748B;
    font-size: 12.5px;
    line-height: 1.55;
}
.user-settings-modern .settings-panel__body {
    padding: 5px 24px;
}
.user-settings-modern .settings-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 18px;
    padding: 17px 0;
}
.user-settings-modern .settings-row + .settings-row {
    border-top: 1px solid #F1F5F9;
}
.user-settings-modern .settings-row__text {
    min-width: 0;
}
.user-settings-modern .settings-row__title {
    display: block;
    margin: 0 0 5px;
    color: #1F2937;
    font-size: 13.5px;
    font-weight: 700;
}
.user-settings-modern .settings-row__desc {
    margin: 0;
    color: #64748B;
    font-size: 12px;
    line-height: 1.6;
}
.user-settings-modern .toggle-switch {
    position: relative;
    width: 43px;
    height: 24px;
    flex: 0 0 43px;
    padding: 0;
    border: 0;
    border-radius: 999px;
    background: #CBD5E1;
    cursor: pointer;
    transition: background .2s ease;
}
.user-settings-modern .toggle-switch.is-on {
    background: #FBBF24;
}
.user-settings-modern .toggle-switch__thumb {
    position: absolute;
    top: 3px;
    left: 3px;
    width: 18px;
    height: 18px;
    border-radius: 50%;
    background: #FFFFFF;
    box-shadow: 0 1px 3px rgba(15, 23, 42, .2);
    transition: transform .2s ease;
}
.user-settings-modern .toggle-switch.is-on .toggle-switch__thumb {
    transform: translateX(19px);
}
.user-settings-modern .security-banner {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    margin: 19px 0 20px;
    padding: 14px 15px;
    border: 1px solid #FDE7A8;
    border-radius: 12px;
    background: #FFFBEB;
    color: #854D0E;
}
.user-settings-modern .security-banner__icon {
    font-size: 19px;
    line-height: 1.3;
}
.user-settings-modern .security-banner strong {
    display: block;
    margin-bottom: 3px;
    font-size: 12.5px;
}
.user-settings-modern .security-banner span {
    display: block;
    font-size: 11.5px;
    line-height: 1.55;
}
.user-settings-modern .password-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 17px;
}
.user-settings-modern .password-field--full {
    grid-column: 1 / -1;
}
.user-settings-modern .password-label {
    display: block;
    margin-bottom: 7px;
    color: #334155;
    font-size: 12.5px;
    font-weight: 700;
}
.user-settings-modern .password-label span {
    color: #DC2626;
}
.user-settings-modern .password-input-wrap {
    position: relative;
}
.user-settings-modern .password-input {
    display: block;
    width: 100%;
    min-height: 44px;
    box-sizing: border-box;
    padding: 10px 44px 10px 13px;
    border: 1px solid #DCE3EC;
    border-radius: 9px;
    outline: none;
    background: #FFFFFF;
    color: #111827;
    font: inherit;
    font-size: 13px;
    transition: border-color .18s ease, box-shadow .18s ease;
}
.user-settings-modern .password-input:focus {
    border-color: #E5A900;
    box-shadow: 0 0 0 3px rgba(251, 191, 36, .16);
}
.user-settings-modern .password-input[aria-invalid="true"] {
    border-color: #DC2626;
}
.user-settings-modern .password-eye {
    position: absolute;
    top: 50%;
    right: 10px;
    display: inline-flex;
    width: 28px;
    height: 28px;
    align-items: center;
    justify-content: center;
    transform: translateY(-50%);
    border: 0;
    border-radius: 7px;
    background: transparent;
    color: #64748B;
    cursor: pointer;
    font-size: 15px;
}
.user-settings-modern .password-eye:hover {
    background: #F1F5F9;
    color: #111827;
}
.user-settings-modern .password-error {
    margin: 6px 0 0;
    color: #DC2626;
    font-size: 11.5px;
}
.user-settings-modern .password-hint {
    margin: 7px 0 0;
    color: #94A3B8;
    font-size: 11px;
}
.user-settings-modern .password-tools {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 12px;
    margin-top: 17px;
}
.user-settings-modern .show-password {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    color: #64748B;
    font-size: 12px;
    cursor: pointer;
}
.user-settings-modern .show-password input {
    accent-color: #D99A00;
}
.user-settings-modern .password-submit {
    display: inline-flex;
    min-height: 42px;
    align-items: center;
    justify-content: center;
    gap: 8px;
    padding: 0 19px;
    border: 0;
    border-radius: 9px;
    background: #FBBF24;
    color: #111827;
    font-size: 12.5px;
    font-weight: 800;
    cursor: pointer;
    transition: background .18s ease, transform .18s ease;
}
.user-settings-modern .password-submit:hover:not(:disabled) {
    transform: translateY(-1px);
    background: #F5AE0B;
}
.user-settings-modern .password-submit:disabled {
    opacity: .65;
    cursor: not-allowed;
}
.user-settings-modern .settings-alert {
    display: flex;
    align-items: flex-start;
    gap: 9px;
    margin: 0 0 17px;
    padding: 12px 14px;
    border-radius: 10px;
    font-size: 12.5px;
    line-height: 1.55;
}
.user-settings-modern .settings-alert--success {
    border: 1px solid #BBF7D0;
    background: #F0FDF4;
    color: #166534;
}
.user-settings-modern .settings-alert--error {
    border: 1px solid #FECACA;
    background: #FEF2F2;
    color: #B91C1C;
}
.user-settings-modern .privacy-button {
    min-height: 36px;
    padding: 0 14px;
    border: 1px solid #FECACA;
    border-radius: 8px;
    background: #FFFFFF;
    color: #B91C1C;
    font-size: 12px;
    font-weight: 700;
    cursor: pointer;
}
.user-settings-modern .privacy-button:hover:not(:disabled) {
    background: #FEF2F2;
}
.user-settings-modern .privacy-button:disabled {
    opacity: .45;
    cursor: not-allowed;
}
@media (max-width: 640px) {
    .user-settings-modern .settings-panel__heading {
        padding: 18px 16px 14px;
    }
    .user-settings-modern .settings-panel__body {
        padding: 4px 16px;
    }
    .user-settings-modern .settings-panel__description {
        margin-left: 0;
    }
    .user-settings-modern .password-grid {
        grid-template-columns: 1fr;
        gap: 14px;
    }
    .user-settings-modern .password-field--full {
        grid-column: auto;
    }
    .user-settings-modern .password-tools {
        align-items: stretch;
        flex-direction: column;
    }
    .user-settings-modern .password-submit {
        width: 100%;
    }
    .user-settings-modern .settings-row {
        align-items: flex-start;
    }
}
`;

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
                aria-checked={Boolean(checked)}
                className={`toggle-switch${checked ? " is-on" : ""}`}
                onClick={() => onChange(!checked)}
            >
                <span className="toggle-switch__thumb" />
            </button>
        </div>
    );
}

function SettingsCard({ icon, title, description, children }) {
    return (
        <section className="settings-panel">
            <div className="settings-panel__heading">
                <h2 className="settings-panel__title">
                    <span className="settings-icon" aria-hidden="true">{icon}</span>
                    {title}
                </h2>
                <p className="settings-panel__description">{description}</p>
            </div>
            <div className="settings-panel__body">{children}</div>
        </section>
    );
}

export default function UserSettings({
    settings,
    onChangeSettings,
    onChangePassword,
}) {
    const [passwordForm, setPasswordForm] = useState(EMPTY_PASSWORD_FORM);
    const [passwordErrors, setPasswordErrors] = useState({});
    const [passwordStatus, setPasswordStatus] = useState(null);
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
        setPasswordErrors((previous) => {
            const next = { ...previous };
            delete next[key];
            if (key === "baru" || key === "konfirmasi") {
                delete next.konfirmasi;
            }
            return next;
        });
    };

    const handlePasswordSubmit = async (event) => {
        event.preventDefault();

        const foundErrors = {};

        if (!passwordForm.lama) {
            foundErrors.lama = "Kata sandi saat ini wajib diisi.";
        }

        if (!passwordForm.baru) {
            foundErrors.baru = "Kata sandi baru wajib diisi.";
        } else if (passwordForm.baru.length < 6) {
            foundErrors.baru = "Kata sandi baru minimal 6 karakter.";
        } else if (passwordForm.baru === passwordForm.lama) {
            foundErrors.baru = "Kata sandi baru harus berbeda dari kata sandi saat ini.";
        }

        if (!passwordForm.konfirmasi) {
            foundErrors.konfirmasi = "Konfirmasi kata sandi wajib diisi.";
        } else if (passwordForm.baru !== passwordForm.konfirmasi) {
            foundErrors.konfirmasi = "Konfirmasi kata sandi belum sama.";
        }

        if (Object.keys(foundErrors).length > 0) {
            setPasswordErrors(foundErrors);
            return;
        }

        if (typeof onChangePassword !== "function") {
            setPasswordStatus({
                type: "error",
                text: "Fitur ubah kata sandi belum terhubung ke server.",
            });
            return;
        }

        setSubmitting(true);
        setPasswordStatus(null);

        try {
            // Nama properti disesuaikan dengan backend: req.body.lama dan req.body.baru.
            await onChangePassword({
                lama: passwordForm.lama,
                baru: passwordForm.baru,
            });

            setPasswordForm(EMPTY_PASSWORD_FORM);
            setPasswordErrors({});
            setShowPassword(false);
            setPasswordStatus({
                type: "success",
                text: "Kata sandi berhasil diubah. Gunakan kata sandi baru saat login berikutnya.",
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

    const renderPasswordField = (key, label, autoComplete, hint) => (
        <div className={`form-group ${key === "lama" ? "password-field--full" : ""}`} style={{ margin: 0 }}>
            <label className="password-label" htmlFor={`password-${key}`}>
                {label} <span>*</span>
            </label>
            <div className="password-input-wrap">
                <input
                    id={`password-${key}`}
                    className="password-input"
                    type={showPassword ? "text" : "password"}
                    autoComplete={autoComplete}
                    value={passwordForm[key]}
                    onChange={(event) => handlePasswordChange(key, event.target.value)}
                    aria-invalid={Boolean(passwordErrors[key])}
                    aria-describedby={passwordErrors[key] ? `password-error-${key}` : undefined}
                    required
                />
                <button
                    type="button"
                    className="password-eye"
                    onClick={() => setShowPassword((value) => !value)}
                    aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                    title={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                >
                    {showPassword ? "◉" : "◎"}
                </button>
            </div>
            {passwordErrors[key] && (
                <p id={`password-error-${key}`} className="password-error" role="alert">
                    {passwordErrors[key]}
                </p>
            )}
            {hint && !passwordErrors[key] && <p className="password-hint">{hint}</p>}
        </div>
    );

    return (
        <section className="settings-page user-settings-modern">
            <style>{pageStyles}</style>

            <div className="user-catalog-header settings-intro">
                <h1>Pengaturan</h1>
                <p>Atur kenyamanan portal, notifikasi, keamanan akun, dan privasi data kamu.</p>
            </div>

            <div className="settings-stack">
                <SettingsCard
                    icon="✦"
                    title="Tampilan"
                    description="Sesuaikan tampilan portal agar lebih nyaman digunakan."
                >
                    <ToggleRow
                        id="setting-sidebar"
                        title="Sidebar tertutup saat halaman dibuka"
                        description="Sidebar ditampilkan ringkas (hanya ikon) setiap kali portal dibuka."
                        checked={settings?.sidebarCollapsed ?? false}
                        onChange={(value) => updateSetting("sidebarCollapsed", value)}
                    />
                </SettingsCard>

                <SettingsCard
                    icon="♧"
                    title="Notifikasi"
                    description="Pilih pemberitahuan yang ingin kamu terima."
                >
                    <ToggleRow
                        id="setting-notif-status"
                        title="Perubahan status laporan"
                        description="Pemberitahuan saat laporan berubah menjadi Dipublikasikan atau Dikembalikan."
                        checked={settings?.notifStatusLaporan ?? false}
                        onChange={(value) => updateSetting("notifStatusLaporan", value)}
                    />
                    <ToggleRow
                        id="setting-notif-serah"
                        title="Pengingat serah barang temuan"
                        description="Pengingat untuk menyerahkan barang temuan ke Pos Pamdal selama laporan berstatus Menunggu Penerimaan Barang."
                        checked={settings?.notifPengingatSerah ?? false}
                        onChange={(value) => updateSetting("notifPengingatSerah", value)}
                    />
                </SettingsCard>

                <SettingsCard
                    icon="⌑"
                    title="Keamanan Akun"
                    description="Perbarui kata sandi untuk menjaga keamanan akunmu."
                >
                    <div className="security-banner">
                        <span className="security-banner__icon" aria-hidden="true">✧</span>
                        <div>
                            <strong>Jaga akunmu tetap aman</strong>
                            <span>Gunakan kata sandi yang sulit ditebak dan jangan bagikan kepada siapa pun. Minimal 6 karakter.</span>
                        </div>
                    </div>

                    <form onSubmit={handlePasswordSubmit} noValidate>
                        {passwordStatus && (
                            <div
                                className={`settings-alert settings-alert--${passwordStatus.type}`}
                                role={passwordStatus.type === "error" ? "alert" : "status"}
                            >
                                <span aria-hidden="true">{passwordStatus.type === "error" ? "!" : "✓"}</span>
                                <span>{passwordStatus.text}</span>
                            </div>
                        )}

                        <div className="password-grid">
                            {renderPasswordField(
                                "lama",
                                "Kata Sandi Saat Ini",
                                "current-password"
                            )}
                            {renderPasswordField(
                                "baru",
                                "Kata Sandi Baru",
                                "new-password",
                                "Minimal 6 karakter."
                            )}
                            {renderPasswordField(
                                "konfirmasi",
                                "Konfirmasi Kata Sandi Baru",
                                "new-password"
                            )}
                        </div>

                        <div className="password-tools">
                            <label className="show-password">
                                <input
                                    type="checkbox"
                                    checked={showPassword}
                                    onChange={(event) => setShowPassword(event.target.checked)}
                                />
                                <span>Tampilkan semua kata sandi</span>
                            </label>

                            <button
                                type="submit"
                                className="password-submit"
                                disabled={submitting}
                            >
                                {submitting ? "Memproses..." : "↻  Ubah Kata Sandi"}
                            </button>
                        </div>
                    </form>
                </SettingsCard>

                <SettingsCard
                    icon="♡"
                    title="Privasi dan Data"
                    description="Kelola data identitas formulir yang tersimpan di browser ini."
                >
                    {privacyStatus && (
                        <div
                            className={`settings-alert settings-alert--${privacyStatus.type}`}
                            role={privacyStatus.type === "error" ? "alert" : "status"}
                        >
                            <span aria-hidden="true">{privacyStatus.type === "error" ? "!" : "✓"}</span>
                            <span>{privacyStatus.text}</span>
                        </div>
                    )}

                    <div className="settings-row">
                        <div className="settings-row__text">
                            <p className="settings-row__title">Data identitas formulir</p>
                            <p className="settings-row__desc">
                                Identitas dari laporan sebelumnya (nama, nomor identitas, alamat, dan nomor telepon)
                                disimpan agar kamu tidak perlu mengisinya ulang.{" "}
                                {identityExists
                                    ? "Saat ini ada data yang tersimpan."
                                    : "Saat ini tidak ada data yang tersimpan."}
                            </p>
                        </div>
                        <button
                            type="button"
                            className="privacy-button"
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
