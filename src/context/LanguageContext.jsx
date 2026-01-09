import { createContext, useState, useContext } from 'react';

const LanguageContext = createContext();

export const translations = {
    es: {
        presentation: {
            title: "Hola soy Izan Gual 👋",
            intro: "Impulso la eficiencia digital con desarrollo web Full-Stack y automatización no-code, especializado en IA y Big Data. | Castellón",
            bio: <>
                Ayudo a empresas a optimizar procesos y tomar decisiones basadas en datos. Diseño soluciones que mejoran la productividad mediante <strong>desarrollo web Full-Stack</strong> (React, PHP, Python) y <strong>automatización</strong> (n8n, Make). Aplico <strong>Inteligencia Artificial</strong> y <strong>Big Data</strong> (Power BI) para convertir datos en conocimiento útil, permitiendo un crecimiento inteligente. 📍 Contratación bonificada (hasta 5.000 €) por Garantía Juvenil. Referencias verificadas por la Cámara de Comercio de Castellón.

                🤝 ¿Hablamos?
            </>
        },
        cv: {
            url: "/files/CV_IzanGualMartínez_ES.pdf"
        },
        technologies: {
            title: "Tecnologías"
        },
        projects: {
            title: "Proyectos"
        },
        age: {
            label: "AÑOS",
            title: "edad"
        },
        experience: {
            label: "AÑOS DE EXPERIENCIA"
        },
        studies: {
            title: "Estudios",
            items: {
                ai: "Especialización de Inteligencia Artificial y Big Data",
                n8n: "Curso de n8n / make / flowise",
                daw: "Grado Superior de Desarrollo de Aplicaciones Web",
                smr: "Grado Medio de Sistemas Microinformáticos y Redes"
            }
        },
        languageChanger: {
            legend: "Elige idioma",
            es: "ES",
            en: "EN",
            esTitle: "Español",
            enTitle: "Inglés"
        },
        languages: {
            es: "Español",
            val: "Valenciano",
            en: "Inglés",
            native: "Nativo"
        },
        discord: {
            online: "En línea",
            idle: "Ausente",
            dnd: "No molestar",
            offline: "Desconectado",
            loading: "Cargando..."
        }
    },
    en: {
        presentation: {
            title: "Hello, I'm Izan Gual 👋",
            intro: "Boosting digital efficiency with Full-Stack web development and no-code automation, specialized in AI and Big Data. | Castellón",
            bio: <>
                I help companies optimize processes and make data-driven decisions. I design solutions that improve productivity through <strong>Full-Stack web development</strong> (React, PHP, Python) and <strong>automation</strong> (n8n, Make). I apply <strong>Artificial Intelligence</strong> and <strong>Big Data</strong> (Power BI) to turn data into useful knowledge, enabling intelligent growth. 📍 Bonified hiring (up to €5,000) via Youth Guarantee. References verified by the Chamber of Commerce of Castellón.
            </>
        },
        cv: {
            url: "/files/CV_IzanGualMartínez_EN.pdf"
        },
        technologies: {
            title: "Technologies"
        },
        projects: {
            title: "Projects"
        },
        age: {
            label: "YEARS OLD",
            title: "age"
        },
        experience: {
            label: "YEARS OF EXPERIENCE"
        },
        studies: {
            title: "Studies",
            items: {
                ai: "Artificial Intelligence and Big Data Specialization",
                n8n: "n8n / make / flowise Course",
                daw: "Higher Technician in Web Application Development",
                smr: "Technician in Microcomputer Systems and Networks"
            }
        },
        languageChanger: {
            legend: "Choose language",
            es: "ES",
            en: "EN",
            esTitle: "Spanish",
            enTitle: "English"
        },
        languages: {
            es: "Spanish",
            val: "Valencian",
            en: "English",
            native: "Native"
        },
        discord: {
            online: "Online",
            idle: "Idle",
            dnd: "Do Not Disturb",
            offline: "Offline",
            loading: "Loading..."
        }
    }
};

export function LanguageProvider({ children }) {
    const [language, setLanguage] = useState(() => {
        return localStorage.getItem('language') || 'es';
    });

    const toggleLanguage = () => {
        setLanguage(prev => {
            const newLang = prev === 'es' ? 'en' : 'es';
            localStorage.setItem('language', newLang);
            return newLang;
        });
    };

    const value = {
        language,
        toggleLanguage,
        t: translations[language]
    };

    return (
        <LanguageContext.Provider value={value}>
            {children}
        </LanguageContext.Provider>
    );
}

export function useLanguage() {
    const context = useContext(LanguageContext);
    if (!context) {
        throw new Error('useLanguage must be used within a LanguageProvider');
    }
    return context;
}
