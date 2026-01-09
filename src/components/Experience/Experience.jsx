import { useState, useEffect } from 'react';
import { useLanguage } from '../../context/LanguageContext';

export default function Experience() {
    const [years, setYears] = useState(0);
    const { t } = useLanguage();

    useEffect(() => {
        const startDate = new Date('2023-09-11');
        const today = new Date();
        let calculatedYears = today.getFullYear() - startDate.getFullYear();
        const m = today.getMonth() - startDate.getMonth();
        if (m < 0 || (m === 0 && today.getDate() < startDate.getDate())) {
            calculatedYears--;
        }
        setYears(calculatedYears);
    }, []);

    return (
        <div style={{
            width: '100%',
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'center',
            textAlign: 'center',
            lineHeight: '1.2',
            padding: '0 10px'
        }}>
            <span style={{ fontSize: 'clamp(1.5rem, 10vw, 5.5rem)', fontWeight: 'bold' }}>+{years}</span>
            <span style={{ fontSize: 'clamp(0.6rem, 3vw, 1rem)', fontWeight: 'bold', textTransform: 'uppercase' }}>{t.experience.label}</span>
        </div>
    );
}
