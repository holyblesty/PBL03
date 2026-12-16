/**
 * File: UserNavbar.jsx
 * Fungsi: Menampilkan navigasi atas, notifikasi, profil, dan menu akun Civitas.
 */
import React, { useEffect, useRef, useState } from 'react';
import { getInitials } from '../utils/akun';

const formatWaktu = (value) => {
    if (!value) return '';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    return new Intl.DateTimeFormat('id-ID', {
        dateStyle: 'medium',
        timeStyle: 'short',
    }).format(date);
};

export default function UserNavbar({
    profile,
    onNavigate,
    notifications = [],
    onReadNotifications,
}) {
    const [showNotifications, setShowNotifications] = useState(false);
    const [showAccountMenu, setShowAccountMenu] = useState(false);
    const rightRef = useRef(null);
    const displayName = profile?.namaLengkap || 'Civitas Kampus';
    const unreadCount = notifications.filter((item) => item.unread).length;

    const handleOpenNotifications = () => {
        setShowAccountMenu(false);
        setShowNotifications((previous) => {
            const next = !previous;
            if (next) onReadNotifications?.();
            return next;
        });
    };

    const handleOpenAccountMenu = () => {
        setShowNotifications(false);
        setShowAccountMenu((previous) => !previous);
    };

    const handleGoTo = (tab, options) => {
        setShowAccountMenu(false);
        setShowNotifications(false);
        onNavigate?.(tab, options);
    };

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (rightRef.current && !rightRef.current.contains(event.target)) {
                setShowNotifications(false);
                setShowAccountMenu(false);
            }
        };
        const handleEscape = (event) => {
            if (event.key === 'Escape') {
                setShowNotifications(false);
                setShowAccountMenu(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        document.addEventListener('keydown', handleEscape);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            document.removeEventListener('keydown', handleEscape);
        };
    }, []);

    const menuItemStyle = {
        display: 'block', width: '100%', textAlign: 'left',
        background: 'none', border: 'none', padding: '0.625rem 0.75rem',
        borderRadius: '0.5rem', fontSize: '0.875rem', fontWeight: '600',
        color: '#111827', cursor: 'pointer', fontFamily: 'inherit',
    };

    return (
        <header style={{
            height: '4.375rem', backgroundColor: '#FFFFFF',
            borderBottom: '0.0625rem solid #E5E7EB',
            display: 'flex', alignItems: 'center', justifyContent: 'flex-end',
            padding: '0 1.5rem', boxSizing: 'border-box',
            position: 'relative', fontFamily: 'system-ui, -apple-system, sans-serif',
            width: '100%', flexShrink: 0,
        }}>
            <div ref={rightRef} style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
                <div style={{ position: 'relative' }}>
                    <button
                        type="button"
                        onClick={handleOpenNotifications}
                        aria-label={`Notifikasi${unreadCount ? `, ${unreadCount} belum dibaca` : ''}`}
                        aria-expanded={showNotifications}
                        title="Notifikasi"
                        style={{
                            background: '#F9FAFB', border: '0.0625rem solid #E5E7EB',
                            cursor: 'pointer', position: 'relative', padding: '0.5rem',
                            borderRadius: '50%', display: 'flex', alignItems: 'center',
                            justifyContent: 'center', transition: 'all 0.15s ease',
                        }}
                        onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#F1F5F9'}
                        onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#F9FAFB'}
                    >
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none"
                            stroke="#111827" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                            <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                        </svg>
                        {unreadCount > 0 && (
                            <span style={{
                                position: 'absolute', top: '2px', right: '2px',
                                minWidth: '17px', height: '17px', padding: '0 3px',
                                boxSizing: 'border-box', backgroundColor: '#DC2626',
                                color: '#FFFFFF', borderRadius: '10px',
                                border: '2px solid #FFFFFF', fontSize: '9px',
                                fontWeight: 700, display: 'flex', alignItems: 'center',
                                justifyContent: 'center',
                            }}>{unreadCount > 9 ? '9+' : unreadCount}</span>
                        )}
                    </button>

                    {showNotifications && (
                        <div style={{
                            position: 'absolute', right: 0, top: '3.125rem',
                            width: 'min(21.25rem, calc(100vw - 2rem))',
                            backgroundColor: '#FFFFFF', border: '1px solid #E5E7EB',
                            borderRadius: '0.75rem',
                            boxShadow: '0 0.625rem 0.9375rem -0.1875rem rgba(0,0,0,0.08)',
                            zIndex: 100, padding: '1rem',
                        }}>
                            <div style={{
                                display: 'flex', justifyContent: 'space-between',
                                alignItems: 'center', marginBottom: '0.75rem',
                                borderBottom: '1px solid #F1F5F9', paddingBottom: '0.625rem',
                            }}>
                                <span style={{ fontSize: '0.875rem', fontWeight: 700, color: '#111827' }}>
                                    Notifikasi
                                </span>
                                <span style={{ fontSize: '0.6875rem', color: '#64748B' }}>
                                    {notifications.length} pemberitahuan
                                </span>
                            </div>
                            <div style={{
                                display: 'flex', flexDirection: 'column', gap: '0.5rem',
                                maxHeight: '19rem', overflowY: 'auto',
                            }}>
                                {notifications.length === 0 ? (
                                    <div style={{
                                        padding: '1.5rem 0.75rem', textAlign: 'center',
                                        color: '#64748B', fontSize: '0.75rem',
                                    }}>
                                        Belum ada notifikasi.
                                    </div>
                                ) : notifications.map((notif) => (
                                    <div key={notif.id} style={{
                                        padding: '0.75rem', borderRadius: '0.5rem',
                                        backgroundColor: notif.unread ? '#FFFBEB' : '#F8FAFC',
                                        border: `1px solid ${notif.unread ? '#FDE68A' : '#E2E8F0'}`,
                                    }}>
                                        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-start' }}>
                                            {notif.unread && (
                                                <span style={{
                                                    width: '7px', height: '7px', borderRadius: '50%',
                                                    backgroundColor: '#DC2626', marginTop: '4px', flexShrink: 0,
                                                }} />
                                            )}
                                            <p style={{
                                                margin: 0, fontSize: '0.78rem', color: '#1F2937',
                                                fontWeight: notif.unread ? 600 : 500, lineHeight: 1.45,
                                            }}>
                                                {notif.pesan || notif.text}
                                            </p>
                                        </div>
                                        <span style={{
                                            display: 'block', marginTop: '0.4rem',
                                            fontSize: '0.67rem', color: '#64748B',
                                        }}>{formatWaktu(notif.waktu) || notif.time}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                <div style={{ width: '1px', height: '24px', backgroundColor: '#E5E7EB' }} />

                <button
                    type="button"
                    onClick={() => handleGoTo('pengaturan')}
                    title="Pengaturan"
                    aria-label="Pengaturan"
                    style={{
                        background: '#F9FAFB', border: '1px solid #E5E7EB',
                        cursor: 'pointer', padding: '0.5rem', borderRadius: '50%',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}
                >
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none"
                        stroke="#111827" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                        <circle cx="12" cy="12" r="3" />
                        <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h0a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h0a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v0a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
                    </svg>
                </button>

                <div style={{ width: '1px', height: '24px', backgroundColor: '#E5E7EB' }} />

                <div style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <button
                        type="button"
                        onClick={() => handleGoTo('profil')}
                        title="Lihat profil"
                        style={{
                            display: 'flex', alignItems: 'center', gap: '0.625rem',
                            background: 'none', border: 'none', padding: 0,
                            cursor: 'pointer', fontFamily: 'inherit',
                        }}
                    >
                        <div style={{ textAlign: 'right' }}>
                            <p style={{
                                margin: 0, fontSize: '0.875rem', fontWeight: 750,
                                color: '#111827', maxWidth: '12rem', overflow: 'hidden',
                                textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                            }}>{displayName}</p>
                            <p style={{ margin: 0, fontSize: '0.6875rem', fontWeight: 600, color: '#64748B' }}>
                                Portal Pengguna
                            </p>
                        </div>
                        <div style={{
                            width: '2.375rem', height: '2.375rem', borderRadius: '50%',
                            backgroundColor: '#111827', color: '#FBBF24',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            fontWeight: 700, fontSize: '0.875rem',
                            border: '0.125rem solid #E5E7EB', overflow: 'hidden',
                        }}>
                            {profile?.foto ? (
                                <img src={profile.foto} alt={`Foto ${displayName}`} style={{
                                    width: '100%', height: '100%', objectFit: 'cover', display: 'block',
                                }} />
                            ) : getInitials(profile?.namaLengkap)}
                        </div>
                    </button>

                    <button
                        type="button"
                        onClick={handleOpenAccountMenu}
                        aria-haspopup="menu"
                        aria-expanded={showAccountMenu}
                        aria-label="Menu profil"
                        title="Menu profil"
                        style={{
                            background: 'none', border: 'none', cursor: 'pointer',
                            padding: '0.25rem', borderRadius: '0.375rem', display: 'flex',
                            alignItems: 'center',
                        }}
                    >
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
                            stroke="#111827" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
                            style={{ transform: showAccountMenu ? 'rotate(180deg)' : 'none', transition: 'transform 0.15s ease' }}>
                            <polyline points="6 9 12 15 18 9" />
                        </svg>
                    </button>

                    {showAccountMenu && (
                        <div role="menu" style={{
                            position: 'absolute', right: 0, top: '3.125rem', width: '13rem',
                            backgroundColor: '#FFFFFF', border: '1px solid #E5E7EB',
                            borderRadius: '0.75rem', boxShadow: '0 0.625rem 0.9375rem -0.1875rem rgba(0,0,0,0.08)',
                            zIndex: 100, padding: '0.5rem',
                        }}>
                            <button type="button" role="menuitem" style={menuItemStyle}
                                onClick={() => handleGoTo('profil')}
                                onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#F1F5F9'}
                                onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}>
                                Lihat Profil
                            </button>
                            <button type="button" role="menuitem" style={menuItemStyle}
                                onClick={() => handleGoTo('profil', { edit: true })}
                                onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#F1F5F9'}
                                onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}>
                                Edit Profil
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </header>
    );
}
