/**
 * File: akun.js
 * Fungsi: Menyimpan konstanta, penyimpanan lokal, dan validasi untuk profil serta pengaturan pengguna.
 * Pembuat: Tim PBLIF03_MA03 (Jesina Holyblesty Simatupang dan Vivian Sarah Diva Alisianoi)
 */

export const PROFILE_STORAGE_KEY = "lost_found_user_profile";
export const SETTINGS_STORAGE_KEY = "lost_found_user_settings";
// Kunci ini sama dengan yang dipakai ReportForm untuk menyimpan data identitas formulir sebelumnya
export const IDENTITY_STORAGE_KEY = "lost_found_previous_form_data";

export const GENDER_OPTIONS = ["Laki-laki", "Perempuan"];
export const CITIZENSHIP_OPTIONS = ["Indonesia", "Asing"];
export const RELIGION_OPTIONS = [
    "Islam",
    "Kristen",
    "Katolik",
    "Hindu",
    "Buddha",
    "Konghucu",
    "Lainnya",
];

// Kolom data diri sesuai form registrasi (US-01)
export const EMPTY_PROFILE = {
    namaLengkap: "",
    jenisKelamin: "",
    kewarganegaraan: "",
    tempatLahir: "",
    tanggalLahir: "",
    agama: "",
    alamat: "",
    nim: "",
    nik: "",
    instansi: "",
    email: "",
    telepon: "",
    foto: "", // Data URL foto profil (opsional)
};

export const DEFAULT_SETTINGS = {
    sidebarCollapsed: false,
    notifStatusLaporan: true,
    notifPengingatSerah: true,
};

// Kolom wajib terisi, kecuali foto (opsional) serta NIM dan NIK (cukup salah satu)
const REQUIRED_PROFILE_FIELDS = Object.keys(EMPTY_PROFILE).filter(
    (field) => !["foto", "nim", "nik"].includes(field)
);

const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_PHOTO_SIZE = 5 * 1024 * 1024;

// Memeriksa file foto sebelum dibuka di dialog crop; mengembalikan pesan error atau string kosong
export const validatePhotoFile = (file) => {
    if (!file || !PHOTO_TYPES.includes(file.type)) {
        return "Format foto harus JPG, PNG, atau WebP.";
    }

    if (file.size > MAX_PHOTO_SIZE) {
        return "Ukuran foto maksimal 5 MB.";
    }

    return "";
};

// Membaca objek dari localStorage dan menggabungkannya dengan nilai bawaan
const loadObject = (key, defaults) => {
    try {
        const saved = localStorage.getItem(key);
        const parsed = saved ? JSON.parse(saved) : null;

        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
            return { ...defaults };
        }

        return Object.keys(defaults).reduce((result, field) => {
            const value = parsed[field];

            result[field] =
                typeof value === typeof defaults[field]
                    ? value
                    : defaults[field];

            return result;
        }, {});
    } catch {
        return { ...defaults };
    }
};

const saveObject = (key, value) => {
    try {
        localStorage.setItem(key, JSON.stringify(value));
    } catch {
        throw new Error("Penyimpanan browser penuh atau tidak tersedia.");
    }
};

export const loadProfile = () => loadObject(PROFILE_STORAGE_KEY, EMPTY_PROFILE);
export const saveProfile = (profile) => saveObject(PROFILE_STORAGE_KEY, profile);

export const loadSettings = () =>
    loadObject(SETTINGS_STORAGE_KEY, DEFAULT_SETTINGS);
export const saveSettings = (settings) =>
    saveObject(SETTINGS_STORAGE_KEY, settings);

// Memeriksa dan menghapus data identitas formulir yang tersimpan di browser
export const hasIdentityData = () => {
    try {
        return Boolean(localStorage.getItem(IDENTITY_STORAGE_KEY));
    } catch {
        return false;
    }
};

export const clearIdentityData = () => {
    try {
        localStorage.removeItem(IDENTITY_STORAGE_KEY);
    } catch {
        throw new Error("Data identitas gagal dihapus.");
    }
};

// Inisial untuk avatar, maksimal dua huruf
export const getInitials = (name) => {
    const words = String(name || "").trim().split(/\s+/).filter(Boolean);

    if (words.length === 0) return "CK";

    return words
        .slice(0, 2)
        .map((word) => word[0].toUpperCase())
        .join("");
};

// Progres kelengkapan profil
export const getProfileProgress = (profile) => {
    const isFilled = (field) => String(profile?.[field] || "").trim() !== "";

    // NIM dan NIK dihitung sebagai satu isian: cukup salah satu yang terisi
    const filled =
        REQUIRED_PROFILE_FIELDS.filter(isFilled).length +
        (isFilled("nim") || isFilled("nik") ? 1 : 0);
    const total = REQUIRED_PROFILE_FIELDS.length + 1;

    return { filled, total, percent: Math.round((filled / total) * 100) };
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Validasi profil, mengembalikan objek { namaKolom: pesanError }
export const validateProfile = (profile) => {
    const errors = {};
    const value = (field) => String(profile[field] || "").trim();

    if (value("namaLengkap").length < 3) {
        errors.namaLengkap = "Nama lengkap minimal 3 karakter.";
    }

    if (!value("jenisKelamin")) {
        errors.jenisKelamin = "Jenis kelamin wajib dipilih.";
    }

    if (!value("kewarganegaraan")) {
        errors.kewarganegaraan = "Kewarganegaraan wajib dipilih.";
    }

    if (!value("tempatLahir")) {
        errors.tempatLahir = "Tempat lahir wajib diisi.";
    }

    if (!value("tanggalLahir")) {
        errors.tanggalLahir = "Tanggal lahir wajib diisi.";
    } else {
        const birthDate = new Date(`${value("tanggalLahir")}T00:00:00`);

        if (
            Number.isNaN(birthDate.getTime()) ||
            birthDate > new Date() ||
            birthDate.getFullYear() < 1900
        ) {
            errors.tanggalLahir = "Tanggal lahir tidak valid.";
        }
    }

    if (!value("agama")) {
        errors.agama = "Agama wajib dipilih.";
    }

    if (!value("alamat")) {
        errors.alamat = "Alamat wajib diisi.";
    }

    // Wajib isi salah satu: NIM atau NIK
    if (!value("nim") && !value("nik")) {
        errors.nim = "Isi NIM atau NIK (salah satu wajib).";
        errors.nik = "Isi NIM atau NIK (salah satu wajib).";
    } else {
        if (value("nim") && !/^\d+$/.test(value("nim"))) {
            errors.nim = "NIM hanya boleh berisi angka.";
        }

        if (value("nik") && !/^\d{16}$/.test(value("nik"))) {
            errors.nik = "NIK harus terdiri dari 16 digit angka.";
        }
    }

    if (!value("instansi")) {
        errors.instansi = "Instansi atau jurusan wajib diisi.";
    }

    if (!value("email")) {
        errors.email = "Email wajib diisi.";
    } else if (!EMAIL_PATTERN.test(value("email"))) {
        errors.email = "Format email tidak valid.";
    }

    const phone = value("telepon").replace(/[\s-]/g, "");

    if (!phone) {
        errors.telepon = "Nomor HP wajib diisi.";
    } else if (!/^\+?\d{9,15}$/.test(phone)) {
        errors.telepon = "Nomor HP harus 9 sampai 15 digit angka.";
    }

    return errors;
};

// Validasi form ubah kata sandi, mengembalikan objek { namaKolom: pesanError }
export const validatePasswordChange = ({ lama, baru, konfirmasi }) => {
    const errors = {};

    if (!lama) {
        errors.lama = "Kata sandi saat ini wajib diisi.";
    }

    if (!baru) {
        errors.baru = "Kata sandi baru wajib diisi.";
    } else if (baru.length < 8 || !/[A-Za-z]/.test(baru) || !/\d/.test(baru)) {
        errors.baru = "Minimal 8 karakter dan mengandung huruf serta angka.";
    } else if (baru === lama) {
        errors.baru = "Kata sandi baru harus berbeda dari kata sandi saat ini.";
    }

    if (!konfirmasi) {
        errors.konfirmasi = "Konfirmasi kata sandi wajib diisi.";
    } else if (konfirmasi !== baru) {
        errors.konfirmasi = "Konfirmasi tidak sama dengan kata sandi baru.";
    }

    return errors;
};
