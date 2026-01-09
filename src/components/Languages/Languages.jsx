import React from 'react';
import { useLanguage } from '../../context/LanguageContext';

export default function Languages() {
    const { t } = useLanguage();

    const languages = [
        {
            name: t.languages.es,
            level: t.languages.native,
            gradient: 'linear-gradient(180deg, #AA151B 25%, #F1BF00 25%, #F1BF00 75%, #AA151B 75%)',
            shadow: '#AA151B'
        },
        {
            name: t.languages.val,
            level: t.languages.native,
            gradient: 'repeating-linear-gradient(180deg, #F1BF00 0, #F1BF00 3px, #DA291C 3px, #DA291C 6px)',
            shadow: '#F59E0B'
        },
        {
            name: t.languages.en,
            level: 'B2',
            gradient: 'linear-gradient(180deg, #012169 33%, #C8102E 33%, #C8102E 66%, #012169 66%)',
            shadow: '#012169'
        },
    ];

    return (
        <div style={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            width: '100%',
            height: '100%',
            padding: '0 10px'
        }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                {languages.map((lang, index) => (
                    <div key={index} style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                        <div style={{
                            width: '24px',
                            height: '24px',
                            borderRadius: '50%',
                            background: lang.gradient,
                            boxShadow: `0 0 10px ${lang.shadow}`,
                            flexShrink: 0
                        }} />
                        <div style={{ display: 'flex', flexDirection: 'column', lineHeight: '1.1' }}>
                            <span style={{ fontSize: '1.1rem', fontWeight: 'bold' }}>{lang.name}</span>
                            <span style={{ fontSize: '0.85rem', opacity: 0.7 }}>{lang.level}</span>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
