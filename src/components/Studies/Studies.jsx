import React from 'react';
import './Studies.css';
import { useLanguage } from '../../context/LanguageContext';

export default function Studies() {
    const { t } = useLanguage();

    const studies = [
        {
            name: t.studies.items.ai,
            opacity: 1,
            shadowOpacity: 0.8
        },
        {
            name: t.studies.items.n8n,
            opacity: 0.8,
            shadowOpacity: 0.6
        },
        {
            name: t.studies.items.daw,
            opacity: 0.6,
            shadowOpacity: 0.4
        },
        {
            name: t.studies.items.smr,
            opacity: 0.4,
            shadowOpacity: 0.2
        },
    ];

    return (
        <div className="studies-container">
            <h2 className="studies-title">{t.studies.title}</h2>
            <div className="studies-list">
                {studies.map((study, index) => (
                    <div key={index} style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                        <div style={{
                            width: '24px',
                            height: '24px',
                            borderRadius: '50%',
                            backgroundColor: 'currentColor',
                            opacity: study.opacity,
                            boxShadow: `0 0 10px currentColor`,
                            flexShrink: 0
                        }} />
                        <div style={{ display: 'flex', flexDirection: 'column', lineHeight: '1.1' }}>
                            <span className="studies-item-text" style={{ fontWeight: 'bold' }}>{study.name}</span>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
