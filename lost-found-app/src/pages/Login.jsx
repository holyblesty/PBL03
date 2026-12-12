
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';


const API_URL = 'http://localhost:2222/api';

export default function Login() {
    const [identifier, setIdentifier] = useState('');
    const [password, setPassword] = useState('');
    const [loginAs, setLoginAs] = useState('civitas');
    const [isLoading, setIsLoading] = useState(false);

    const navigate = useNavigate();

    const handleLoginSubmit = async (e) => {
        e.preventDefault();

        const nikNim = identifier.trim();

        if (!nikNim || !password) {
            alert('Mohon isi NIK/NIM dan kata sandi!');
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
                    identifier: nikNim,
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
                    Masuk menggunakan NIK/NIM dan kata sandi yang telah terdaftar.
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
                            onClick={() => setLoginAs('civitas')}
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
                            onClick={() => setLoginAs('pamdal')}
                            aria-pressed={loginAs === 'pamdal'}
                        >
                            Admin/Pamdal
                        </button>
                    </div>
                </div>

                {/* NIK / NIM */}
                <div className="form-group">
                    <label htmlFor="identifier">NIK / NIM</label>

                    <input
                        type="text"
                        id="identifier"
                        placeholder="Masukkan NIK atau NIM"
                        value={identifier}
                        onChange={(e) => setIdentifier(e.target.value)}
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
                <p>
                    Belum memiliki akun?{' '}
                    <Link to="/register" className="auth-link">
                        Daftar di sini
                    </Link>
                </p>

                <small className="pamdal-info">
                    Akun Admin/Pamdal digunakan untuk keperluan pengelolaan sistem.
                </small>
            </div>
        </div>
    );
}
