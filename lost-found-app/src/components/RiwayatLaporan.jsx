import React, { useMemo, useState } from "react";

const STATUS_STYLES = {
    Dipublikasikan: "published",
    "Menunggu Penerimaan Barang": "waiting",
    Dikembalikan: "returned",
};

const getReportType = (item) => {
    const type = String(item?.jenisLaporan || item?.jenis || "").toLowerCase();

    if (type === "hilang" || type === "kehilangan") return "Kehilangan";
    if (type === "temuan" || type === "penemuan") return "Penemuan";

    return "";
};

const formatDate = (value) => {
    if (!value) return "-";

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;

    return date.toLocaleDateString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
    });
};

export default function RiwayatLaporan({ reports = [], onEdit, onDelete }) {
    const [selectedDetail, setSelectedDetail] = useState(null);
    const [filterStatus, setFilterStatus] = useState("Semua");
    const [searchQuery, setSearchQuery] = useState("");

    const isFinished = (item) => item.status === "Dikembalikan";

    const canEditOrDelete = (item) => {
        if (isFinished(item)) return false;

        const jenis = getReportType(item);

        if (jenis === "Kehilangan") return true;

        return (
            jenis === "Penemuan" &&
            item.status === "Menunggu Penerimaan Barang"
        );
    };

    const activeCount = reports.filter((item) => !isFinished(item)).length;
    const finishedCount = reports.filter(isFinished).length;

    const filteredReports = useMemo(() => {
        const query = searchQuery.trim().toLowerCase();

        return reports.filter((item) => {
            const matchesStatus =
                filterStatus === "Semua" ||
                (filterStatus === "Aktif" && !isFinished(item)) ||
                (filterStatus === "Selesai" && isFinished(item));

            const searchableValues = [
                item.namaBarang,
                getReportType(item),
                item.kategori,
                item.lokasi,
                item.deskripsi,
                item.status,
            ];

            const matchesSearch =
                !query ||
                searchableValues.some((value) =>
                    String(value ?? "").toLowerCase().includes(query)
                );

            return matchesStatus && matchesSearch;
        });
    }, [reports, filterStatus, searchQuery]);

    const getStatusClass = (status) =>
        STATUS_STYLES[status] || "default";

    if (selectedDetail) {
        const detail = selectedDetail;
        const statusClass = getStatusClass(detail.status);

        return (
            <main className="riwayat-page">
                <button
                    type="button"
                    className="riwayat-back-button"
                    onClick={() => setSelectedDetail(null)}
                >
                    <span aria-hidden="true">←</span>
                    Kembali ke Riwayat Laporan
                </button>

                <section className="riwayat-detail-card">
                    <div className="riwayat-detail-heading">
                        <div>
                            <div className="riwayat-eyebrow">
                                {getReportType(detail) || "Laporan"} · ID #{detail.id}
                            </div>
                            <h2>{detail.namaBarang || "Nama barang tidak tersedia"}</h2>
                        </div>
                        <span className={`riwayat-status riwayat-status--${statusClass}`}>
                            {detail.status || "Status tidak tersedia"}
                        </span>
                    </div>

                    <div className="riwayat-detail-section">
                        <h3>Informasi Barang</h3>
                        <div className="riwayat-detail-grid">
                            <div className="riwayat-detail-field">
                                <span>Kategori</span>
                                <strong>{detail.kategori || "-"}</strong>
                            </div>
                            <div className="riwayat-detail-field">
                                <span>Lokasi Kejadian</span>
                                <strong>{detail.lokasi || "-"}</strong>
                            </div>
                            <div className="riwayat-detail-field">
                                <span>Tanggal Kejadian</span>
                                <strong>{formatDate(detail.tanggalKejadian || detail.tanggal)}</strong>
                            </div>
                            {detail.tanggalSelesai && (
                                <div className="riwayat-detail-field">
                                    <span>Tanggal Selesai</span>
                                    <strong>{formatDate(detail.tanggalSelesai)}</strong>
                                </div>
                            )}
                        </div>
                    </div>

                    {(detail.buktiFoto || detail.foto) && (
                        <div className="riwayat-detail-section">
                            <h3>Foto Barang</h3>
                            <img
                                className="riwayat-detail-photo"
                                src={detail.buktiFoto || detail.foto}
                                alt={detail.namaBarang || "Foto barang"}
                            />
                        </div>
                    )}

                    {(detail.fotoLokasi || detail.foto_lokasi_path) && (
                        <div className="riwayat-detail-section">
                            <h3>Foto Lokasi</h3>
                            <img
                                className="riwayat-detail-photo"
                                src={detail.fotoLokasi || detail.foto_lokasi_path}
                                alt={`Foto lokasi ${detail.lokasi || "kejadian"}`}
                            />
                        </div>
                    )}

                    <div className="riwayat-detail-section">
                        <h3>Deskripsi Barang</h3>
                        <p className="riwayat-detail-description">
                            {detail.deskripsi || "Tidak ada deskripsi barang."}
                        </p>
                    </div>

                    <div className={`riwayat-status-note riwayat-status-note--${statusClass}`}>
                        <strong>Informasi Status</strong>
                        <p>
                            {detail.pesanPamdal ||
                                `Status laporan: ${detail.status || "Belum tersedia"}.`}
                        </p>
                    </div>

                    <div className="riwayat-completion">
                        <div className="riwayat-completion-icon" aria-hidden="true">
                            {isFinished(detail) ? "✓" : "i"}
                        </div>
                        <div>
                            <h3>{isFinished(detail) ? "Laporan Selesai" : "Status Penyelesaian"}</h3>
                            <p>
                                {isFinished(detail)
                                    ? "Barang telah dikembalikan kepada pemilik dan prosesnya telah dicatat oleh tim Pamdal."
                                    : "Laporan ini masih aktif. Proses tindak lanjut dan serah terima barang dilakukan secara langsung bersama tim Pamdal di pos pengamanan."}
                            </p>
                        </div>
                    </div>
                </section>
            </main>
        );
    }

    return (
        <main className="riwayat-page">
            <header className="riwayat-header">
                <div>
                    <span className="riwayat-kicker">AKTIVITAS AKUN</span>
                    <h1>Riwayat Laporan</h1>
                    <p>
                        Pantau perkembangan laporan kehilangan dan penemuan barang
                        yang telah kamu kirimkan.
                    </p>
                </div>
                <div className="riwayat-header-count">
                    <span>Total laporan</span>
                    <strong>{reports.length}</strong>
                </div>
            </header>

            <section className="riwayat-summary" aria-label="Ringkasan laporan">
                {[
                    { label: "Semua Laporan", value: reports.length, key: "Semua", icon: "▤" },
                    { label: "Laporan Aktif", value: activeCount, key: "Aktif", icon: "◷" },
                    { label: "Selesai", value: finishedCount, key: "Selesai", icon: "✓" },
                ].map((summary) => (
                    <button
                        key={summary.key}
                        type="button"
                        className={`riwayat-summary-card ${
                            filterStatus === summary.key ? "is-active" : ""
                        }`}
                        onClick={() => setFilterStatus(summary.key)}
                        aria-pressed={filterStatus === summary.key}
                    >
                        <span className="riwayat-summary-icon" aria-hidden="true">
                            {summary.icon}
                        </span>
                        <span className="riwayat-summary-copy">
                            <strong>{summary.value}</strong>
                            <span>{summary.label}</span>
                        </span>
                        <span className="riwayat-summary-arrow" aria-hidden="true">↗</span>
                    </button>
                ))}
            </section>

            <section className="riwayat-list-section">
                <div className="riwayat-list-heading">
                    <div>
                        <h2>Daftar Laporan Saya</h2>
                        <p>Informasi laporan yang pernah kamu buat.</p>
                    </div>
                    <span className="riwayat-result-count">
                        {filteredReports.length} laporan
                    </span>
                </div>

                <div className="riwayat-toolbar">
                    <label className="riwayat-search">
                        <span aria-hidden="true">⌕</span>
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(event) => setSearchQuery(event.target.value)}
                            placeholder="Cari nama barang, kategori, atau lokasi..."
                            aria-label="Cari laporan"
                        />
                        {searchQuery && (
                            <button
                                type="button"
                                onClick={() => setSearchQuery("")}
                                aria-label="Hapus pencarian"
                            >
                                ×
                            </button>
                        )}
                    </label>

                    <div className="riwayat-filter">
                        {[
                            { label: "Semua", value: "Semua" },
                            { label: "Aktif", value: "Aktif" },
                            { label: "Selesai", value: "Selesai" },
                        ].map((filter) => (
                            <button
                                key={filter.value}
                                type="button"
                                className={filterStatus === filter.value ? "is-active" : ""}
                                onClick={() => setFilterStatus(filter.value)}
                                aria-pressed={filterStatus === filter.value}
                            >
                                {filter.label}
                            </button>
                        ))}
                    </div>
                </div>

                {filteredReports.length > 0 ? (
                    <div className="riwayat-list">
                        {filteredReports.map((item) => {
                            const reportType = getReportType(item);
                            const statusClass = getStatusClass(item.status);
                            const showEditDelete = canEditOrDelete(item);

                            return (
                                <article className="riwayat-report-card" key={item.id}>
                                    <div className={`riwayat-report-accent ${
                                        reportType === "Penemuan" ? "is-found" : "is-lost"
                                    }`} />

                                    <div className="riwayat-report-main">
                                        <div className="riwayat-report-top">
                                            <div className="riwayat-report-title">
                                                <div className="riwayat-report-meta">
                                                    <span className={`riwayat-type-badge ${
                                                        reportType === "Penemuan" ? "is-found" : "is-lost"
                                                    }`}>
                                                        {reportType || "Laporan"}
                                                    </span>
                                                    <span className="riwayat-report-id">ID #{item.id}</span>
                                                </div>
                                                <h3>{item.namaBarang || "Nama barang tidak tersedia"}</h3>
                                            </div>
                                            <span className={`riwayat-status riwayat-status--${statusClass}`}>
                                                {item.status || "Status tidak tersedia"}
                                            </span>
                                        </div>

                                        <div className="riwayat-report-info">
                                            <span><b aria-hidden="true">▦</b>{item.kategori || "Kategori tidak tersedia"}</span>
                                            <span><b aria-hidden="true">⌖</b>{item.lokasi || "Lokasi tidak tersedia"}</span>
                                            <span><b aria-hidden="true">▣</b>{formatDate(item.tanggalKejadian || item.tanggal)}</span>
                                        </div>

                                        <p className="riwayat-report-message">
                                            {item.pesanPamdal ||
                                                `Status laporan: ${item.status || "Belum tersedia"}.`}
                                        </p>

                                        <div className="riwayat-report-actions">
                                            {showEditDelete && (
                                                <>
                                                    <button
                                                        type="button"
                                                        className="riwayat-action-button riwayat-action-edit"
                                                        onClick={() => onEdit?.(item)}
                                                    >
                                                        Edit Laporan
                                                    </button>
                                                    <button
                                                        type="button"
                                                        className="riwayat-action-button riwayat-action-delete"
                                                        onClick={() => onDelete?.(item.id)}
                                                    >
                                                        Hapus
                                                    </button>
                                                </>
                                            )}
                                            <button
                                                type="button"
                                                className="riwayat-action-button riwayat-action-detail"
                                                onClick={() => setSelectedDetail(item)}
                                            >
                                                Lihat Detail <span aria-hidden="true">→</span>
                                            </button>
                                        </div>
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                ) : (
                    <div className="riwayat-empty">
                        <div className="riwayat-empty-icon" aria-hidden="true">⌕</div>
                        <h3>{reports.length === 0 ? "Belum Ada Laporan" : "Laporan Tidak Ditemukan"}</h3>
                        <p>
                            {reports.length === 0
                                ? "Laporan yang kamu buat akan muncul di halaman ini."
                                : "Coba gunakan kata kunci lain atau ubah filter status."}
                        </p>
                        {searchQuery && (
                            <button type="button" onClick={() => setSearchQuery("")}>
                                Hapus pencarian
                            </button>
                        )}
                    </div>
                )}
            </section>
        </main>
    );
}
