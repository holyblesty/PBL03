import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';


const API_URL = 'http://localhost:2222/api';

// NIM = 10 angka
const FORMAT_NIM = /^\d{10}$/;

export default function Login() {
    const [identifier, setIdentifier] = useState('');
    const [password, setPassword] = useState('');
    const [loginAs, setLoginAs] = useState('civitas');
    const [isLoading, setIsLoading] = useState(false);

    const navigate = useNavigate();

    const isPamdal = loginAs === 'pamdal';

    // Ganti jenis akun sekaligus mengosongkan isian
    const gantiJenisAkun = (jenis) => {
        setLoginAs(jenis);
        setIdentifier('');
        setPassword('');
    };

    const handleIdentifierChange = (e) => {
        const nilai = e.target.value;

        if (isPamdal) {
            setIdentifier(nilai.replace(/\s/g, '').slice(0, 30));
        } else {
            setIdentifier(nilai.replace(/\D/g, '').slice(0, 10));
        }
    };

    const handleLoginSubmit = async (e) => {
        e.preventDefault();

        const idLogin = identifier.trim();

        if (!idLogin || !password) {
            alert(isPamdal
                ? 'Mohon isi username dan kata sandi!'
                : 'Mohon isi NIM dan kata sandi!');
            return;
        }

        if (!isPamdal && !FORMAT_NIM.test(idLogin)) {
            alert('NIM harus 10 angka!');
            return;
        }

        try {
            setIsLoading(true);

            // Mengirim data login ke Backend
            const response = await fetch(`${API_URL}/login`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    identifier: idLogin,
                    password: password,
                    role: loginAs,
                }),
            });

            const data = await response.json();

            // Jika validasi login gagal
            if (!response.ok || !data.success) {
                alert(data.message || 'Login gagal. Periksa kembali akun Anda.');
                return;
            }

            // Menyimpan token autentikasi dan informasi pengguna
            localStorage.setItem('authToken', data.token);
            localStorage.setItem(
                'loginUser',
                JSON.stringify(data.user)
            );

            alert(`Login berhasil. Selamat datang, ${data.user.nama}!`);

            // Mengarahkan pengguna berdasarkan role
            if (data.user.role === 'pamdal') {
                navigate('/dashboard');
            } else {
                navigate('/user-dashboard');
            }

        } catch (error) {
            console.error('Error saat login:', error);

            alert(
                'Tidak dapat terhubung ke server. Pastikan Backend sedang berjalan.'
            );
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="auth-card">
            <div className="auth-header">
                <div className="auth-badge">
                    <span className="shield-icon">🛡️</span>
                    Autentikasi Sistem
                </div>

                <h2>Masuk Akun</h2>

                <p className="auth-desc">
                    {isPamdal
                        ? 'Masuk menggunakan akun Admin/Pamdal yang telah disediakan.'
                        : 'Masuk menggunakan NIM dan kata sandi akun kampus Anda.'}
                </p>
            </div>

            <form onSubmit={handleLoginSubmit} className="auth-form">
                {/* PILIH JENIS AKUN */}
                <div className="form-group">
                    <label>Masuk sebagai</label>

                    <div className="login-role-switch">
                        <button
                            type="button"
                            className={
                                loginAs === 'civitas'
                                    ? 'login-role-button active'
                                    : 'login-role-button'
                            }
                            onClick={() => gantiJenisAkun('civitas')}
                            aria-pressed={loginAs === 'civitas'}
                        >
                            Civitas Kampus
                        </button>

                        <button
                            type="button"
                            className={
                                loginAs === 'pamdal'
                                    ? 'login-role-button active'
                                    : 'login-role-button'
                            }
                            onClick={() => gantiJenisAkun('pamdal')}
                            aria-pressed={loginAs === 'pamdal'}
                        >
                            Admin/Pamdal
                        </button>
                    </div>
                </div>

                {/* NIM (civitas) / USERNAME (pamdal) */}
                <div className="form-group">
                    <label htmlFor="identifier">
                        {isPamdal ? 'Username' : 'NIM'}
                    </label>

                    <input
                        type="text"
                        id="identifier"
                        placeholder={isPamdal ? 'Contoh: pamdal1' : 'Masukkan NIM (10 angka)'}
                        value={identifier}
                        onChange={handleIdentifierChange}
                        inputMode={isPamdal ? 'text' : 'numeric'}
                        maxLength={isPamdal ? 30 : 10}
                        autoComplete="username"
                        required
                    />
                </div>

                {/* KATA SANDI */}
                <div className="form-group">
                    <label htmlFor="password">Kata Sandi</label>

                    <input
                        type="password"
                        id="password"
                        placeholder="Masukkan kata sandi"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        autoComplete="current-password"
                        required
                    />
                </div>

                <button
                    type="submit"
                    className="btn-primary btn-full"
                    disabled={isLoading}
                >
                    {isLoading ? 'Memproses...' : 'Masuk'}
                </button>
            </form>

            <div className="auth-footer">
                {!isPamdal && (
                    <p>
                        Belum memiliki akun?{' '}
                        <Link to="/register" className="auth-link">
                            Daftar di sini
                        </Link>
                    </p>
                )}

                <small className="pamdal-info">
                    Akun Admin/Pamdal digunakan untuk keperluan pengelolaan sistem.
                </small>
            </div>
        </div>
    );
}