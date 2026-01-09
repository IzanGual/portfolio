import { useState, useEffect } from 'react';
import { useLanguage } from '../../context/LanguageContext';

export default function Age() {
    const [age, setAge] = useState(0);
    const { t } = useLanguage();

    useEffect(() => {
        const birthDate = new Date('2005-02-14');
        const today = new Date();
        let calculatedAge = today.getFullYear() - birthDate.getFullYear();
        const m = today.getMonth() - birthDate.getMonth();
        if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
            calculatedAge--;
        }
        setAge(calculatedAge);
    }, []);

    return (
        <div style={{
            width: '100%',
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'center',
            lineHeight: '1.2'
        }}>
            <span style={{ fontSize: '1rem', fontWeight: 'normal' }}>{t.age.title}</span>
            <span style={{ fontSize: '4rem', fontWeight: 'bold' }}>{age}</span>
            <span style={{ fontSize: '1.2rem', fontWeight: 'bold', textTransform: 'uppercase' }}>{t.age.label}</span>
        </div>
    );
}
