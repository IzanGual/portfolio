import { useState, useEffect } from 'react';
import { useLanguage } from '../../context/LanguageContext';

// ----------------------------------------------------------------------
// CONFIGURATION
// ----------------------------------------------------------------------
// PASTE YOUR AEMET API KEY HERE
const AEMET_API_KEY = 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJpZXN2ZGEuaXphbWFyQGdtYWlsLmNvbSIsImp0aSI6ImNiMDlhNGViLWQ1YjAtNDE5Mi05YzAyLTQxMTkyNWY4OGU4OSIsImlzcyI6IkFFTUVUIiwiaWF0IjoxNzY3OTUxODgzLCJ1c2VySWQiOiJjYjA5YTRlYi1kNWIwLTQxOTItOWMwMi00MTE5MjVmODhlODkiLCJyb2xlIjoiIn0.vq0dsOS8p5FidD5Bzq9__Z74NHxuJZQQuCT_v7ot_zw';
const MUNICIPALITY_CODE = '12040'; // Castellón de la Plana
// ----------------------------------------------------------------------

export default function Weather() {
    const [weather, setWeather] = useState(null);
    const [loading, setLoading] = useState(true);
    const [time, setTime] = useState(new Date());
    const { language } = useLanguage();

    // Clock
    useEffect(() => {
        const timer = setInterval(() => setTime(new Date()), 1000);
        return () => clearInterval(timer);
    }, []);

    // Weather Fetch
    useEffect(() => {
        const fetchWeather = async () => {
            try {
                // Step 1: Get Data URL (via Proxy)
                // Using Hourly Prediction for accurate sky state
                const res1 = await fetch(`/api/aemet/opendata/api/prediccion/especifica/municipio/horaria/${MUNICIPALITY_CODE}`, {
                    headers: {
                        'api_key': AEMET_API_KEY
                    }
                });
                const data1 = await res1.json();

                if (data1.estado === 200 && data1.datos) {
                    // Step 2: Get Actual Data (via Proxy)
                    const proxyUrl = data1.datos.replace('https://opendata.aemet.es', '/api/aemet');
                    const res2 = await fetch(proxyUrl);
                    const data2 = await res2.json();

                    // data2 is an array of predictions. We need the one for the current day and hour.
                    if (data2 && data2.length > 0) {
                        const today = new Date();
                        const currentHour = today.getHours().toString().padStart(2, '0'); // "09", "14", etc.

                        // Find today's prediction block
                        // AEMET returns array of days. We look for the one matching today.
                        // However, usually the first element [0] is the current/closest day.
                        const todayPred = data2[0].prediccion.dia[0];

                        // Find the closest hour data
                        // estadoCielo and temperatura are arrays with 'periodo' (hour)
                        const skyState = todayPred.estadoCielo.find(item => item.periodo === currentHour);
                        const tempState = todayPred.temperatura.find(item => item.periodo === currentHour);

                        if (skyState && tempState) {
                            setWeather({
                                description: skyState.descripcion,
                                id: skyState.value, // e.g., "11", "11n"
                                temp: tempState.value
                            });
                        }
                    }
                }
            } catch (error) {
                console.error("Error fetching weather:", error);
            } finally {
                setLoading(false);
            }
        };

        fetchWeather();
        // Poll every 30 mins
        const interval = setInterval(fetchWeather, 30 * 60 * 1000);
        return () => clearInterval(interval);
    }, []);

    // Helper to get emoji based on weather description/id
    const getWeatherEmoji = () => {
        if (!weather) return '☁️'; // Default

        const desc = weather.description.toLowerCase();
        const id = weather.id; // e.g., "11", "11n"

        // Mapping based on user request and AEMET codes

        // ☀️ Despejado (11, 11n)
        if (desc.includes('despejado') || id === '11' || id === '11n') return '☀️';

        // 🌤️ Poco nuboso (12)
        if (desc.includes('poco nuboso') || id === '12') return '🌤️';

        // ⛅ Intervalos nubosos (13)
        if (desc.includes('intervalos nubosos') || id === '13') return '⛅';

        // ☁️ Nuboso (14)
        if (desc.includes('nuboso') && !desc.includes('muy') && !desc.includes('intervalos')) return '☁️';

        // 🌥️ Muy nuboso / Cubierto (15, 16)
        if (desc.includes('muy nuboso') || desc.includes('cubierto') || id === '15' || id === '16') return '🌥️';

        // 🌧️ Lluvia
        if (desc.includes('lluvia') && !desc.includes('chubascos') && !desc.includes('tormenta')) return '🌧️';

        // 🌦️ Chubascos
        if (desc.includes('chubascos')) return '🌦️';

        // ⛈️ Tormenta
        if (desc.includes('tormenta')) return '⛈️';

        // ❄️ Nieve
        if (desc.includes('nieve') && !desc.includes('débil')) return '❄️';

        // 🌨️ Nieve débil
        if (desc.includes('nieve') && desc.includes('débil')) return '🌨️';

        // 🌫️ Niebla / bruma
        if (desc.includes('niebla') || desc.includes('bruma')) return '🌫️';

        // 🌬️ Viento
        if (desc.includes('viento')) return '🌬️';

        // 🧊 Heladas
        if (desc.includes('helada')) return '🧊';

        // Fallback
        return '☁️';
    };

    const formatTime = (date) => {
        const locale = language === 'es' ? 'es-ES' : 'en-US';
        return date.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
    };

    const formatDate = (date) => {
        const locale = language === 'es' ? 'es-ES' : 'en-US';
        return date.toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' });
    };

    return (
        <div style={{
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            width: '100%',
            height: '100%',
            padding: '10px',
            boxSizing: 'border-box',
            fontFamily: 'inherit'
        }}>
            {/* Top: Location */}
            <div style={{ fontSize: '1.2rem', fontWeight: 'bold', opacity: 0.9 }}>
                Castellón
            </div>

            {/* Middle: Weather Info */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                <div style={{ fontSize: '3rem', lineHeight: 1 }}>
                    {getWeatherEmoji()}
                </div>
                <div style={{ fontSize: '2.5rem', fontWeight: 'bold', lineHeight: 1 }}>
                    {weather ? weather.temp : '--'}°
                </div>
            </div>

            {/* Bottom: Date & Time */}
            <div style={{ display: 'flex', flexDirection: 'column' }}>
                <span style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>
                    {formatTime(time)}
                </span>
                <span style={{ fontSize: '0.9rem', opacity: 0.7, textTransform: 'capitalize' }}>
                    {formatDate(time)}
                </span>
            </div>
        </div>
    );
}