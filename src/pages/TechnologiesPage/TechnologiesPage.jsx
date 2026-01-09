import React from 'react';
import { useNavigate } from 'react-router-dom';
import '../ComingSoon.css';

export default function TechnologiesPage() {
    const navigate = useNavigate();

    return (
        <div className="coming-soon-container">
            <h1 className="coming-soon-text">Disponible en un futuro cercano</h1>
            <button className="back-button" onClick={() => navigate('/')} aria-label="Volver">
                <svg viewBox="0 0 24 24">
                    <path d="M19 12H5M12 19l-7-7 7-7" />
                </svg>
            </button>
        </div>
    );
}
