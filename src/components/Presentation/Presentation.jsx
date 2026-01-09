import './Presentation.css'

import { useLanguage } from '../../context/LanguageContext'

export default function Presentation() {
    const { t } = useLanguage();
    return (
        <div className="presentation">
            <div className="presentation__top">
                <div className="presentation__image-container">
                    <div className="presentation__image-placeholder">
                        <img src="/imgs/profile.png" alt="Profile" />
                    </div>
                </div>
                <div className="presentation__intro-content">
                    <h1 className="presentation__title">{t.presentation.title}</h1>
                    <p className="presentation__intro">
                        {t.presentation.intro}
                    </p>
                </div>
            </div>
            <div className="presentation__bottom">
                <p className="presentation__bio">
                    {t.presentation.bio}
                </p>
            </div>
        </div>
    )
}
