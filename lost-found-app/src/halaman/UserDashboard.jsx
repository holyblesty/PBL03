/**
 * File: UserDashboard.jsx
 * Fungsi: Menampilkan dashboard pengguna, katalog barang, serta riwayat laporan.
 * Pembuat: Tim PBLIF03_MA03
 */

import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getToken, logout } from "../data/auth";
import UserSidebar from "../components/UserSidebar";
import UserNavbar from "../components/UserNavbar";
import ReportForm from "../components/ReportForm";
import ItemDetail from "../components/ItemDetail";
import RiwayatLaporan from "../components/RiwayatLaporan";
import UserFooter from "../components/UserFooter";
import UserProfile from "../components/UserProfile";
import UserSettings from "../components/UserSettings";
import {
    loadProfile,
    loadSettings,
    saveProfile,
    saveSettings,
} from "../utils/akun";
import "../App.css";

const API_URL = "http://localhost:2222/api/laporan";
const PASSWORD_API_URL = "http://localhost:2222/api/ubah-password";
const REPORTS_STORAGE_KEY = "lost_found_user_reports";

const KATEGORI_OPTIONS = [
    "Elektronik",
    "Dokumen dan Identitas",
    "Aksesori",
    "Barang Pribadi",
    "Kunci",
    "Lainnya",
];

const LOKASI_OPTIONS = [
    "Kantin",
    "Mushola",
    "Parkiran",
    "Gedung Utama",
    "Gedung TA",
    "Smoking Area",
    "Gedung Techno",
];

// Mengambil laporan dari localStorage
const loadUserReports = () => {
    try {
        const savedReports = localStorage.getItem(REPORTS_STORAGE_KEY);
        const parsedReports = savedReports ? JSON.parse(savedReports) : [];
        return Array.isArray(parsedReports) ? parsedReports : [];
    } catch {
        return [];
    }
};

// Menyimpan laporan ke localStorage
const saveUserReports = (reports) => {
    try {
        localStorage.setItem(
            REPORTS_STORAGE_KEY,
            JSON.stringify(reports)
        );
    } catch {
        throw new Error("Penyimpanan browser penuh atau tidak tersedia.");
    }
};

// Mengubah foto menjadi Data URL
const fileToDataUrl = (file) => {
    if (!(file instanceof File)) {
        return Promise.resolve(file || "");
    }

    return new Promise((resolve, reject) => {
        const reader = new FileReader();

        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error("Foto gagal dibaca."));

        reader.readAsDataURL(file);
    });
};

// Membaca respons API dan memastikan server mengirim JSON
const readApiResponse = async (response) => {
    const responseText = await response.text();

    if (!responseText) {
        return {};
    }

    try {
        return JSON.parse(responseText);
    } catch {
        if (responseText.trim().startsWith("<")) {
            throw new Error(
                `Server mengirim halaman HTML, bukan JSON (HTTP ${response.status}). Periksa alamat API dan terminal server.`
            );
        }

        throw new Error(
            `Respons server tidak valid (HTTP ${response.status}).`
        );
    }
};

// Menyesuaikan jenis laporan
const getReportType = (report) => {
    const type = String(
        report?.jenisLaporan || report?.jenis || ""
    ).toLowerCase();

    if (type === "hilang" || type === "kehilangan") {
        return "Kehilangan";
    }

    if (type === "temuan" || type === "penemuan") {
        return "Penemuan";
    }

    return "";
};

// Mengubah tanggal dan jam ke format Indonesia (WIB)
const formatTanggalWaktu = (tanggal, waktu) => {
    if (!tanggal) return "-";

    const tanggalString = String(tanggal);
    const tanggalCocok = tanggalString.match(/^(\d{4})-(\d{2})-(\d{2})$/);

    // Tanggal dari kolom DATE MySQL tidak perlu dikonversi zona waktu.
    const tanggalObj = tanggalCocok
        ? new Date(
              Date.UTC(
                  Number(tanggalCocok[1]),
                  Number(tanggalCocok[2]) - 1,
                  Number(tanggalCocok[3])
              )
          )
        : new Date(tanggalString);

    if (Number.isNaN(tanggalObj.getTime())) return "-";

    const tanggalTampil = new Intl.DateTimeFormat("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: tanggalCocok ? "UTC" : "Asia/Jakarta",
    }).format(tanggalObj);

    const jamString = waktu ? String(waktu).slice(0, 5) : "";
    const jamTampil = jamString
        ? jamString.replace(":", ".")
        : "";

    return jamTampil
        ? `${tanggalTampil} · ${jamTampil} WIB`
        : tanggalTampil;
};

// Memeriksa apakah laporan masih dapat diedit
const isReportEditable = (report) => {
    if (!report || report.status === "Dikembalikan") {
        return false;
    }

    const jenis = getReportType(report);

    if (jenis === "Kehilangan") {
        return true;
    }

    return (
        jenis === "Penemuan" &&
        report.status === "Menunggu Penerimaan Barang"
    );
};

export default function UserDashboard() {
    const navigate = useNavigate();

    const [activeTab, setActiveTab] = useState("dashboard");
    const [settings, setSettings] = useState(loadSettings);
    const [profile, setProfile] = useState(loadProfile);

    const [sidebarCollapsed, setSidebarCollapsed] = useState(
        () => loadSettings().sidebarCollapsed
    );

    const [selectedItem, setSelectedItem] = useState(null);
    const [userReports, setUserReports] = useState(loadUserReports);
    const [editingReport, setEditingReport] = useState(null);

    const mainRef = useRef(null);

    // State data API
    const [apiReports, setApiReports] = useState([]);
    const [historyApiReports, setHistoryApiReports] = useState([]);
    const [historyLoading, setHistoryLoading] = useState(false);
    const [historyError, setHistoryError] = useState("");
    const [notifications, setNotifications] = useState([]);
    const [readNotificationIds, setReadNotificationIds] = useState(() => {
        try {
            return JSON.parse(localStorage.getItem("lost_found_read_notifications") || "[]");
        } catch {
            return [];
        }
    });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    // State pencarian dan filter
    const [searchQuery, setSearchQuery] = useState("");
    const [filterJenis, setFilterJenis] = useState("Kehilangan");
    const [filterKategori, setFilterKategori] = useState("");
    const [filterLokasi, setFilterLokasi] = useState("");

    // Mengambil data laporan dari database
    const fetchReports = async () => {
        try {
            const response = await fetch(API_URL, {
                headers: {
                    Accept: "application/json",
                    ...(getToken()
                        ? { Authorization: `Bearer ${getToken()}` }
                        : {}),
                },
            });

            const data = await readApiResponse(response);

            if (!response.ok) {
                throw new Error(
                    data.message || "Gagal mengambil data laporan."
                );
            }

            if (!Array.isArray(data)) {
                throw new Error(
                    "Format data laporan dari server tidak valid."
                );
            }

            setApiReports(data);
            setError("");

            return data;
        } catch (err) {
            setError(
                err.message || "Tidak dapat terhubung ke server."
            );
            throw err;
        } finally {
            setLoading(false);
        }
    };

    // Mengambil seluruh riwayat milik Civitas dari database, termasuk status nonpublik.
    const fetchHistoryReports = async () => {
        setHistoryLoading(true);
        try {
            const response = await fetch(`${API_URL}/riwayat`, {
                headers: {
                    Accept: "application/json",
                    Authorization: `Bearer ${getToken() || ""}`,
                },
            });
            const data = await readApiResponse(response);

            if (!response.ok) {
                throw new Error(data.message || "Gagal mengambil riwayat laporan.");
            }
            if (!Array.isArray(data)) {
                throw new Error("Format riwayat laporan dari server tidak valid.");
            }

            setHistoryApiReports(data);
            setHistoryError("");
            return data;
        } catch (err) {
            setHistoryError(err.message || "Riwayat laporan gagal dimuat.");
            throw err;
        } finally {
            setHistoryLoading(false);
        }
    };

    // Mengambil notifikasi konfirmasi Pamdal dari database.
    const fetchNotifications = async () => {
        const response = await fetch("http://localhost:2222/api/notifikasi", {
            headers: {
                Accept: "application/json",
                Authorization: `Bearer ${getToken() || ""}`,
            },
        });
        const data = await readApiResponse(response);
        if (!response.ok) throw new Error(data.message || "Gagal mengambil notifikasi.");
        if (!Array.isArray(data)) throw new Error("Format notifikasi dari server tidak valid.");
        setNotifications(data);
        return data;
    };

    const handleReadNotifications = () => {
        const ids = notifications.map((item) => String(item.id));
        const updatedIds = [...new Set([...readNotificationIds, ...ids])];
        setReadNotificationIds(updatedIds);
        localStorage.setItem("lost_found_read_notifications", JSON.stringify(updatedIds));
    };

    useEffect(() => {
        fetchReports().catch(() => {
            // Pesan error sudah diatur di fetchReports
        });
        fetchHistoryReports().catch(() => {
            // Pesan error sudah diatur di fetchHistoryReports
        });
        fetchNotifications().catch((err) => console.error("Notifikasi gagal dimuat:", err));
        const notificationInterval = window.setInterval(() => {
            fetchNotifications().catch((err) => console.error("Notifikasi gagal diperbarui:", err));
        }, 15000);
        return () => window.clearInterval(notificationInterval);
    }, []);

    // Status riwayat selalu mengikuti data terbaru dari database.
    const historyReports = historyApiReports.map((report) => ({
        ...report,
        id: report.id_laporan || report.id,
        jenis: getReportType(report),
        tanggal: report.tanggalKejadian || report.tanggal_kejadian,
        waktu: report.waktuKejadian || report.waktu_kejadian,
        foto: report.foto || report.foto_path || "",
        fotoLokasi: report.fotoLokasi || report.foto_lokasi_path || "",
        deskripsi: [
            report.merekModel || report.merek_model,
            report.warna,
            report.deskripsi,
            report.kronologi,
        ]
            .filter(Boolean)
            .join(" • "),
    }));

    // Mengubah format data API
    const activeReports = apiReports
        .map((report) => ({
            ...report,
            id: report.id_laporan,
            namaBarang: report.nama_barang,
            jenis: getReportType({
                jenisLaporan: report.jenis_laporan,
            }),
            kategori: report.kategori,
            lokasi: report.lokasi,
            detailLokasi: report.detail_lokasi || "",
            ruangan: report.ruangan || "",
            tanggal: report.tanggal_kejadian,
            waktu: report.waktu_kejadian,
            foto: report.foto_path,
            fotoLokasi: report.foto_lokasi_path || "",
            deskripsi: [
                report.merek_model,
                report.warna,
                report.deskripsi,
                report.kronologi,
            ]
                .filter(Boolean)
                .join(" • "),
        }))
        .filter((item) => item.status === "Dipublikasikan");

    // Menyimpan perubahan laporan
    const persistReports = (updatedReports) => {
        saveUserReports(updatedReports);
        setUserReports(updatedReports);
    };

    // Menambahkan atau mengedit laporan
    const handleSubmitReport = async (payload) => {
        try {
            const foto = await fileToDataUrl(payload.foto);
            const fotoLokasi = await fileToDataUrl(payload.fotoLokasi);

            // Jika sedang mengedit laporan
            if (editingReport) {
                const currentReport = historyReports.find(
                    (item) => String(item.id) === String(editingReport.id)
                );

                if (!currentReport || !isReportEditable(currentReport)) {
                    setEditingReport(null);
                    setActiveTab("riwayat-laporan");

                    window.alert(
                        "Laporan ini sudah tidak dapat diedit karena statusnya telah berubah."
                    );

                    return;
                }

                // Mengirim perubahan laporan ke database menggunakan PUT
                const response = await fetch(
                    `${API_URL}/${editingReport.id}`,
                    {
                        method: "PUT",
                        headers: {
                            "Content-Type": "application/json",
                            Accept: "application/json",
                            Authorization: `Bearer ${getToken() || ""}`,
                        },
                        body: JSON.stringify({
                            ...payload,
                            foto,
                            fotoLokasi,
                        }),
                    }
                );

                const result = await readApiResponse(response);

                if (!response.ok) {
                    throw new Error(
                        result.message || "Laporan gagal diperbarui."
                    );
                }

                // Memperbarui riwayat laporan di localStorage
                const updatedReport = {
                    ...currentReport,
                    ...payload,
                    foto,
                    fotoLokasi,
                    id: editingReport.id,
                    status: currentReport.status,
                    dibuatPada: currentReport.dibuatPada,
                };

                const updatedReports = userReports.map((item) =>
                    String(item.id) === String(editingReport.id)
                        ? updatedReport
                        : item
                );

                persistReports(updatedReports);

                // Mengambil ulang katalog dari database
                try {
                    await Promise.all([fetchReports(), fetchHistoryReports()]);
                } catch (refreshError) {
                    console.error(
                        "Laporan berhasil diperbarui, tetapi data gagal dimuat ulang:",
                        refreshError
                    );
                }

                setEditingReport(null);
                setActiveTab("riwayat-laporan");

                return;
            }

            // Mengirim laporan baru ke database menggunakan POST
            const response = await fetch(API_URL, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Accept: "application/json",
                    Authorization: `Bearer ${getToken() || ""}`,
                },
                body: JSON.stringify({
                    ...payload,
                    foto,
                    fotoLokasi,
                }),
            });

            const result = await readApiResponse(response);

            if (!response.ok) {
                throw new Error(
                    result.message || "Laporan gagal disimpan."
                );
            }

            // Membuat data laporan untuk riwayat pengguna
            const report = {
                ...payload,
                foto,
                fotoLokasi,
                id: result.id,
                status: result.status,
                jenisLaporan: result.jenis_laporan,
                dibuatPada: new Date().toISOString(),
            };

            // Menyimpan salinan laporan untuk riwayat pengguna.
            // Jika localStorage gagal, laporan tetap sudah tersimpan di MySQL.
            const updatedReports = [report, ...userReports];

            try {
                persistReports(updatedReports);
            } catch (storageError) {
                setUserReports(updatedReports);

                console.error(
                    "Laporan tersimpan di database, tetapi riwayat browser gagal disimpan:",
                    storageError
                );
            }

            // Memperbarui katalog.
            // Kegagalan refresh tidak membatalkan POST yang sudah berhasil.
            try {
                await Promise.all([fetchReports(), fetchHistoryReports()]);
            } catch (refreshError) {
                console.error(
                    "Laporan tersimpan, tetapi data gagal diperbarui:",
                    refreshError
                );
            }

            setEditingReport(null);
            setActiveTab("riwayat-laporan");
        } catch (error) {
            window.alert(error.message || "Laporan gagal disimpan.");
            throw error;
        }
    };

    // Mengedit laporan
    const handleEditReport = (report) => {
        if (!isReportEditable(report)) {
            window.alert(
                "Laporan ini tidak dapat diedit karena statusnya sudah tidak memenuhi ketentuan."
            );
            return;
        }

        setEditingReport(report);
        setSelectedItem(null);
        setActiveTab("laporan");
    };

    // Menghapus laporan
    const handleDeleteReport = (reportId) => {
        const report = userReports.find(
            (item) => item.id === reportId
        );

        if (!isReportEditable(report)) {
            window.alert(
                "Laporan ini tidak dapat dihapus karena statusnya sudah tidak memenuhi ketentuan."
            );
            return;
        }

        const confirmed = window.confirm(
            "Yakin ingin menghapus laporan ini? Tindakan ini tidak dapat dibatalkan."
        );

        if (!confirmed) return;

        persistReports(
            userReports.filter((item) => item.id !== reportId)
        );
    };

    // Filter katalog
    const filteredReports = activeReports.filter((item) => {
        const keyword = searchQuery.trim().toLowerCase();

        const matchesSearch =
            String(item.namaBarang || "").toLowerCase().includes(keyword) ||
            String(item.deskripsi || "").toLowerCase().includes(keyword) ||
            String(item.lokasi || "").toLowerCase().includes(keyword);

        const matchesJenis =
            filterJenis === "Semua" || item.jenis === filterJenis;

        const matchesKategori =
            filterKategori === "" || item.kategori === filterKategori;

        const matchesLokasi =
            filterLokasi === "" ||
            String(item.lokasi || "")
                .toLowerCase()
                .includes(filterLokasi.toLowerCase());

        return (
            matchesSearch &&
            matchesJenis &&
            matchesKategori &&
            matchesLokasi
        );
    });

    // Navigasi sidebar dan footer
    const handleNavigate = (tab) => {
        setActiveTab(tab);
        setSelectedItem(null);

        if (tab === "riwayat-laporan") {
            fetchHistoryReports().catch(() => {
                // Pesan error sudah diatur di fetchHistoryReports
            });
        }

        if (mainRef.current) {
            mainRef.current.scrollTo({
                top: 0,
                behavior: "smooth",
            });
        }
    };

    // Menyimpan perubahan profil
    const handleSaveProfile = (updatedProfile) => {
        saveProfile(updatedProfile);
        setProfile(updatedProfile);
    };

    // Menyimpan pengaturan
    const handleChangeSettings = (updatedSettings) => {
        try {
            saveSettings(updatedSettings);
        } catch (error) {
            window.alert(error.message || "Pengaturan gagal disimpan.");
            return;
        }

        if (
            updatedSettings.sidebarCollapsed !==
            settings.sidebarCollapsed
        ) {
            setSidebarCollapsed(updatedSettings.sidebarCollapsed);
        }

        setSettings(updatedSettings);
    };

    // Mengubah kata sandi
    const handleChangePassword = async (payload) => {
        let response;

        try {
            response = await fetch(PASSWORD_API_URL, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${getToken() || ""}`,
                },
                body: JSON.stringify(payload),
            });
        } catch {
            throw new Error("Tidak dapat terhubung ke server.");
        }

        if (!response.ok) {
            let message = "Kata sandi gagal diubah.";

            try {
                const data = await response.json();
                message = data?.message || message;
            } catch {
                // Respons server bukan JSON
            }

            throw new Error(message);
        }
    };

    // Logout akun Civitas
    const handleLogout = () => {
        const confirmed = window.confirm(
            "Apakah kamu yakin ingin keluar dari akun?"
        );

        if (!confirmed) return;

        logout();
        navigate("/login", { replace: true });
    };

    // Reset filter
    const resetFilters = () => {
        setSearchQuery("");
        setFilterJenis("Kehilangan");
        setFilterKategori("");
        setFilterLokasi("");
    };

    const jumlahSemua = activeReports.length;

    const jumlahKehilangan = activeReports.filter(
        (item) => item.jenis === "Kehilangan"
    ).length;

    const jumlahPenemuan = activeReports.filter(
        (item) => item.jenis === "Penemuan"
    ).length;

    // Menampilkan halaman sesuai menu aktif
    const renderMainContent = () => {
        if (selectedItem) {
            return (
                <ItemDetail
                    item={selectedItem}
                    onBack={() => setSelectedItem(null)}
                />
            );
        }

        if (activeTab === "profil") {
            return (
                <UserProfile
                    profile={profile}
                    onSave={handleSaveProfile}
                />
            );
        }

        if (activeTab === "pengaturan") {
            return (
                <UserSettings
                    settings={settings}
                    onChangeSettings={handleChangeSettings}
                    onChangePassword={handleChangePassword}
                />
            );
        }

        if (activeTab === "laporan") {
            return (
                <ReportForm
                    key={editingReport?.id || "new-report"}
                    initialReport={editingReport}
                    onSubmitReport={handleSubmitReport}
                    onCancelEdit={() => {
                        setEditingReport(null);
                        setActiveTab("riwayat-laporan");
                    }}
                />
            );
        }

        if (activeTab === "riwayat-laporan") {
            return (
                <>
                    {historyLoading && (
                        <p style={{ color: "#64748B" }}>Memuat riwayat laporan...</p>
                    )}
                    {historyError && (
                        <p style={{ color: "#DC2626" }}>{historyError}</p>
                    )}
                    <RiwayatLaporan
                        reports={historyReports}
                        onEdit={handleEditReport}
                        onDelete={handleDeleteReport}
                    />
                </>
            );
        }

        return (
            <>
                <div
                    className="user-catalog-header"
                    style={{ marginBottom: "24px" }}
                >
                    <h1>Daftar Barang Hilang & Temuan</h1>
                    <p>
                        Temukan barang yang hilang atau bantu mengembalikan
                        barang yang ditemukan di lingkungan kampus.
                    </p>
                </div>

                {loading && (
                    <p style={{ color: "#64748B" }}>
                        Memuat data laporan...
                    </p>
                )}

                {error && (
                    <p style={{ color: "#DC2626" }}>
                        {error}
                    </p>
                )}

                {/* PANEL PENCARIAN DAN FILTER */}
                <div
                    style={{
                        backgroundColor: "#FFFFFF",
                        border: "1px solid #E5E7EB",
                        borderRadius: "12px",
                        padding: "20px",
                        marginBottom: "20px",
                        boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
                    }}
                >
                    <div style={{ marginBottom: "16px" }}>
                        <label
                            style={{
                                display: "block",
                                fontSize: "13px",
                                fontWeight: "600",
                                color: "#374151",
                                marginBottom: "7px",
                            }}
                        >
                            Cari Barang
                        </label>

                        <div
                            className="search-input-wrapper"
                            style={{ width: "100%" }}
                        >
                            <svg
                                width="15"
                                height="15"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="#6B7280"
                                strokeWidth="2.5"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            >
                                <circle cx="11" cy="11" r="8" />
                                <line
                                    x1="21"
                                    y1="21"
                                    x2="16.65"
                                    y2="16.65"
                                />
                            </svg>

                            <input
                                type="text"
                                placeholder="Cari nama barang, deskripsi, atau lokasi..."
                                value={searchQuery}
                                onChange={(e) =>
                                    setSearchQuery(e.target.value)
                                }
                            />
                        </div>
                    </div>

                    <div
                        style={{
                            display: "grid",
                            gridTemplateColumns:
                                "repeat(auto-fit, minmax(200px, 1fr))",
                            gap: "12px",
                        }}
                    >
                        <div>
                            <label
                                style={{
                                    display: "block",
                                    fontSize: "13px",
                                    fontWeight: "600",
                                    color: "#374151",
                                    marginBottom: "7px",
                                }}
                            >
                                Kategori
                            </label>

                            <select
                                value={filterKategori}
                                onChange={(e) =>
                                    setFilterKategori(e.target.value)
                                }
                                style={selectStyle}
                            >
                                <option value="">Semua Kategori</option>
                                {KATEGORI_OPTIONS.map((kategori) => (
                                    <option key={kategori} value={kategori}>
                                        {kategori}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label
                                style={{
                                    display: "block",
                                    fontSize: "13px",
                                    fontWeight: "600",
                                    color: "#374151",
                                    marginBottom: "7px",
                                }}
                            >
                                Area Lokasi
                            </label>

                            <select
                                value={filterLokasi}
                                onChange={(e) =>
                                    setFilterLokasi(e.target.value)
                                }
                                style={selectStyle}
                            >
                                <option value="">Semua Area Lokasi</option>
                                {LOKASI_OPTIONS.map((lokasi) => (
                                    <option key={lokasi} value={lokasi}>
                                        {lokasi}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div
                            style={{
                                display: "flex",
                                alignItems: "end",
                            }}
                        >
                            <button
                                onClick={resetFilters}
                                style={{
                                    ...selectStyle,
                                    fontWeight: "600",
                                    cursor: "pointer",
                                }}
                            >
                                Reset Filter
                            </button>
                        </div>
                    </div>
                </div>

                {/* TAB JENIS LAPORAN */}
                <div
                    style={{
                        backgroundColor: "#FFFFFF",
                        borderBottom: "1px solid #E5E7EB",
                        marginBottom: "20px",
                    }}
                >
                    <div
                        style={{
                            display: "flex",
                            gap: "25px",
                            overflowX: "auto",
                        }}
                    >
                        {[
                            {
                                label: "Hilang",
                                value: "Kehilangan",
                                count: jumlahKehilangan,
                            },
                            {
                                label: "Temuan",
                                value: "Penemuan",
                                count: jumlahPenemuan,
                            },
                            {
                                label: "Semua",
                                value: "Semua",
                                count: jumlahSemua,
                            },
                        ].map((tab) => (
                            <button
                                key={tab.value}
                                onClick={() => setFilterJenis(tab.value)}
                                style={{
                                    padding: "12px 4px",
                                    border: "none",
                                    borderBottom:
                                        filterJenis === tab.value
                                            ? "2px solid #2563EB"
                                            : "2px solid transparent",
                                    backgroundColor: "transparent",
                                    color:
                                        filterJenis === tab.value
                                            ? "#2563EB"
                                            : "#6B7280",
                                    fontWeight:
                                        filterJenis === tab.value
                                            ? "700"
                                            : "500",
                                    cursor: "pointer",
                                }}
                            >
                                {tab.label} ({tab.count})
                            </button>
                        ))}
                    </div>
                </div>

                <div
                    style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        marginBottom: "16px",
                    }}
                >
                    <p
                        style={{
                            margin: 0,
                            fontSize: "13px",
                            color: "#6B7280",
                        }}
                    >
                        Menampilkan{" "}
                        <strong style={{ color: "#374151" }}>
                            {filteredReports.length}
                        </strong>{" "}
                        barang aktif
                    </p>
                </div>

                {/* KATALOG BARANG AKTIF */}
                <div
                    style={{
                        display: "grid",
                        gridTemplateColumns:
                            "repeat(auto-fill, minmax(280px, 1fr))",
                        gap: "20px",
                        marginBottom: "24px",
                    }}
                >
                    {!loading && !error && filteredReports.length > 0 ? (
                        filteredReports.map((item) => {
                            const isKehilangan =
                                item.jenis === "Kehilangan";

                            return (
                                <div
                                    key={item.id}
                                    style={{
                                        backgroundColor: "#FFFFFF",
                                        borderRadius: "12px",
                                        border: "1px solid #E5E7EB",
                                        overflow: "hidden",
                                        boxShadow:
                                            "0 1px 3px rgba(0,0,0,0.05)",
                                        display: "flex",
                                        flexDirection: "column",
                                    }}
                                >
                                    <div
                                        style={{
                                            position: "relative",
                                            height: "180px",
                                            backgroundColor: "#F3F4F6",
                                            overflow: "hidden",
                                        }}
                                    >
                                        {item.foto && (
                                            <img
                                                src={item.foto}
                                                alt={item.namaBarang}
                                                style={{
                                                    width: "100%",
                                                    height: "100%",
                                                    objectFit: "cover",
                                                }}
                                            />
                                        )}

                                        <span
                                            style={{
                                                position: "absolute",
                                                top: "12px",
                                                right: "12px",
                                                backgroundColor: isKehilangan
                                                    ? "#FEF3C7"
                                                    : "#D1FAE5",
                                                color: isKehilangan
                                                    ? "#D97706"
                                                    : "#059669",
                                                padding: "5px 10px",
                                                borderRadius: "20px",
                                                fontSize: "11px",
                                                fontWeight: "700",
                                            }}
                                        >
                                            {item.jenis}
                                        </span>
                                    </div>

                                    <div
                                        style={{
                                            padding: "16px",
                                            flex: 1,
                                        }}
                                    >
                                        <h3
                                            style={{
                                                fontSize: "16px",
                                                fontWeight: "700",
                                                color: "#1F2937",
                                                margin: "0 0 8px 0",
                                            }}
                                        >
                                            {item.namaBarang}
                                        </h3>

                                        <div style={metaStyle}>
                                            🏷️ {item.kategori}
                                        </div>

                                        <div style={metaStyle}>
                                            📍 {item.lokasi}
                                        </div>

                                        <div style={metaStyle}>
                                            📅 {formatTanggalWaktu(
                                                item.tanggal,
                                                item.waktu
                                            )}
                                        </div>

                                        <p
                                            style={{
                                                fontSize: "13px",
                                                color: "#6B7280",
                                                lineHeight: "1.5",
                                                display: "-webkit-box",
                                                WebkitLineClamp: 2,
                                                WebkitBoxOrient: "vertical",
                                                overflow: "hidden",
                                                margin: 0,
                                            }}
                                        >
                                            {item.deskripsi}
                                        </p>
                                    </div>

                                    <div style={{ padding: "0 16px 16px" }}>
                                        <button
                                            onClick={() =>
                                                setSelectedItem(item)
                                            }
                                            style={{
                                                width: "100%",
                                                padding: "10px 14px",
                                                backgroundColor: "#2563EB",
                                                color: "#FFFFFF",
                                                border: "none",
                                                borderRadius: "7px",
                                                fontSize: "12px",
                                                fontWeight: "600",
                                                cursor: "pointer",
                                            }}
                                        >
                                            Lihat Detail →
                                        </button>
                                    </div>
                                </div>
                            );
                        })
                    ) : (
                        !loading &&
                        !error && (
                            <div
                                style={{
                                    gridColumn: "1 / -1",
                                    textAlign: "center",
                                    padding: "50px 20px",
                                    backgroundColor: "#FFFFFF",
                                    borderRadius: "12px",
                                    border: "1px solid #E5E7EB",
                                    color: "#6B7280",
                                }}
                            >
                                <div
                                    style={{
                                        fontSize: "35px",
                                        marginBottom: "10px",
                                    }}
                                >
                                    🔍
                                </div>

                                <h3
                                    style={{
                                        margin: "0 0 6px",
                                        color: "#374151",
                                        fontSize: "16px",
                                    }}
                                >
                                    Barang tidak ditemukan
                                </h3>

                                <p style={{ margin: 0, fontSize: "13px" }}>
                                    Coba ubah kata kunci atau filter pencarian.
                                </p>
                            </div>
                        )
                    )}
                </div>
            </>
        );
    };

    return (
        <div
            className="dashboard-container"
            style={{
                display: "flex",
                width: "100%",
                height: "100dvh",
                minHeight: 0,
                overflow: "hidden",
            }}
        >
            <UserSidebar
                activeTab={activeTab}
                collapsed={sidebarCollapsed}
                onToggle={() =>
                    setSidebarCollapsed((prev) => !prev)
                }
                setActiveTab={handleNavigate}
                onLogout={handleLogout}
            />

            <main
                ref={mainRef}
                className="dashboard-main"
                style={{
                    flex: 1,
                    minWidth: 0,
                    minHeight: 0,
                    height: "100dvh",
                    overflowY: "auto",
                    overflowX: "hidden",
                    display: "flex",
                    flexDirection: "column",
                }}
            >
                <UserNavbar
                    profile={profile}
                    onNavigate={handleNavigate}
                    notifications={notifications.map((item) => ({
                        ...item,
                        unread: !readNotificationIds.includes(String(item.id)),
                    }))}
                    onReadNotifications={handleReadNotifications}
                />

                <div
                    className="dashboard-content"
                    style={{
                        padding: "24px",
                        flex: "1 0 auto",
                        minHeight: 0,
                    }}
                >
                    {renderMainContent()}
                </div>

                <UserFooter onNavigate={handleNavigate} />
            </main>
        </div>
    );
}

const selectStyle = {
    width: "100%",
    padding: "10px 12px",
    borderRadius: "7px",
    border: "1px solid #D1D5DB",
    backgroundColor: "#FFFFFF",
    color: "#374151",
    fontSize: "13px",
    outline: "none",
};

const metaStyle = {
    fontSize: "12px",
    color: "#6B7280",
    marginBottom: "7px",
};