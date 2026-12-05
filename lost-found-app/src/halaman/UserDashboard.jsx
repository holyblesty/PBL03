/**
 * File: UserDashboard.jsx
 * Fungsi: Menampilkan dashboard pengguna, katalog barang, serta riwayat laporan.
 * Pembuat: Tim PBLIF03_MA03 (Jesina Holyblesty Simatupang dan Vivian Sarah Diva Alisianoi)
 */

import React, { useEffect, useRef, useState } from "react";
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

const API_URL = "http://localhost:5000/api/laporan";
// Endpoint ubah kata sandi belum tersedia di backend; sesuaikan setelah modul login selesai
const PASSWORD_API_URL = "http://localhost:5000/api/pengguna/kata-sandi";
const REPORTS_STORAGE_KEY = "lost_found_user_reports";

const KATEGORI_OPTIONS = [
    "Dompet",
    "Botol Minum",
    "Kunci",
    "Elektronik",
    "Pakaian",
    "Aksesoris",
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

// Mengambil laporan sementara dari localStorage
const loadUserReports = () => {
    try {
        const savedReports = localStorage.getItem(REPORTS_STORAGE_KEY);
        const parsedReports = savedReports ? JSON.parse(savedReports) : [];

        return Array.isArray(parsedReports) ? parsedReports : [];
    } catch {
        return [];
    }
};

// Menyimpan laporan sementara ke localStorage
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
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    // State pencarian dan filter
    const [searchQuery, setSearchQuery] = useState("");
    const [filterJenis, setFilterJenis] = useState("Semua");
    const [filterKategori, setFilterKategori] = useState("");
    const [filterLokasi, setFilterLokasi] = useState("");

    // Mengambil data laporan dari database melalui API
    useEffect(() => {
        const fetchReports = async () => {
            try {
                const response = await fetch(API_URL);

                if (!response.ok) {
                    throw new Error("Gagal mengambil data laporan.");
                }

                const data = await response.json();
                setApiReports(Array.isArray(data) ? data : []);
                setError("");
            } catch (err) {
                setError(err.message || "Tidak dapat terhubung ke server.");
            } finally {
                setLoading(false);
            }
        };

        fetchReports();
    }, []);

    // Menyesuaikan format laporan localStorage
    const reportsForDisplay = userReports.map((report) => ({
        ...report,
        jenis: getReportType(report),
        tanggal: report.tanggalKejadian || report.tanggal,
        deskripsi: [
            report.merekModel,
            report.warna,
            report.deskripsi,
            report.kronologi,
        ]
            .filter(Boolean)
            .join(" • "),
    }));

    // Riwayat sementara masih menggunakan localStorage
    const historyReports = reportsForDisplay;

    // Mengubah format data API agar sesuai dengan tampilan katalog
    const activeReports = apiReports
        .map((report) => ({
            ...report,
            namaBarang: report.nama_barang,
            jenis: getReportType({
                jenisLaporan: report.jenis_laporan,
            }),
            kategori: report.kategori,
            lokasi: report.lokasi,
            tanggal: report.tanggal_kejadian,
            foto: report.foto,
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

    // Menyimpan perubahan laporan sementara
    const persistReports = (updatedReports) => {
        saveUserReports(updatedReports);
        setUserReports(updatedReports);
    };

    // Menambahkan atau mengedit laporan
    const handleSubmitReport = async (payload) => {
        try {
            const foto = await fileToDataUrl(payload.foto);

            if (editingReport) {
                const currentReport = userReports.find(
                    (item) => item.id === editingReport.id
                );

                if (!currentReport || !isReportEditable(currentReport)) {
                    setEditingReport(null);
                    setActiveTab("riwayat-laporan");

                    window.alert(
                        "Laporan ini sudah tidak dapat diedit karena statusnya telah berubah."
                    );

                    return;
                }
            }

            const report = {
                ...payload,
                foto,
                id: editingReport?.id || Date.now(),
                dibuatPada:
                    editingReport?.dibuatPada || new Date().toISOString(),
            };

            const updatedReports = editingReport
                ? userReports.map((item) =>
                    item.id === editingReport.id ? report : item
                )
                : [report, ...userReports];

            persistReports(updatedReports);
            setEditingReport(null);
            setActiveTab("riwayat-laporan");
        } catch (error) {
            window.alert(error.message || "Laporan gagal disimpan.");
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

    // Dipakai sidebar dan footer agar perilaku navigasinya sama
    const handleNavigate = (tab) => {
        setActiveTab(tab);
        setSelectedItem(null);
        mainRef.current?.scrollTo({ top: 0, behavior: "smooth" });
    };

    // Menyimpan perubahan profil (melempar error jika penyimpanan gagal)
    const handleSaveProfile = (updatedProfile) => {
        saveProfile(updatedProfile);
        setProfile(updatedProfile);
    };

    // Menyimpan pengaturan dan langsung menerapkan pengaturan sidebar
    const handleChangeSettings = (updatedSettings) => {
        try {
            saveSettings(updatedSettings);
        } catch (error) {
            window.alert(error.message || "Pengaturan gagal disimpan.");
            return;
        }

        if (updatedSettings.sidebarCollapsed !== settings.sidebarCollapsed) {
            setSidebarCollapsed(updatedSettings.sidebarCollapsed);
        }

        setSettings(updatedSettings);
    };

    // Mengirim perubahan kata sandi ke server
    const handleChangePassword = async (payload) => {
        let response;

        try {
            response = await fetch(PASSWORD_API_URL, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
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
                // Respons server bukan JSON, gunakan pesan bawaan
            }

            throw new Error(message);
        }
    };

    // Mengatur ulang filter
    const resetFilters = () => {
        setSearchQuery("");
        setFilterJenis("Semua");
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
                <RiwayatLaporan
                    reports={historyReports}
                    onEdit={handleEditReport}
                    onDelete={handleDeleteReport}
                />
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
                                label: "Semua",
                                value: "Semua",
                                count: jumlahSemua,
                            },
                            {
                                label: "Kehilangan",
                                value: "Kehilangan",
                                count: jumlahKehilangan,
                            },
                            {
                                label: "Penemuan",
                                value: "Penemuan",
                                count: jumlahPenemuan,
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
                                            📅 {item.tanggal}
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
                height: "100vh",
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
            />

            <main
                ref={mainRef}
                className="dashboard-main"
                style={{
                    flex: 1,
                    minWidth: 0,
                    height: "100vh",
                    overflowY: "auto",
                    display: "flex",
                    flexDirection: "column",
                }}
            >
                <UserNavbar profile={profile} onNavigate={handleNavigate} />

                <div
                    className="dashboard-content"
                    style={{
                        padding: "24px",
                        flex: 1,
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