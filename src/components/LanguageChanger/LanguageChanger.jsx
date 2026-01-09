import { useRef } from "react";
import "./LanguageChanger.css";
import { useLanguage } from "../../context/LanguageContext";

export default function LanguageChanger() {
    const fieldsetRef = useRef(null);
    const previousRef = useRef(null);
    const { language, toggleLanguage, t } = useLanguage();

    const handleChange = (langValue, cOption) => {
        if (language !== langValue) {
            toggleLanguage();
        }

        if (fieldsetRef.current) {
            fieldsetRef.current.setAttribute("c-previous", previousRef.current ?? "");

            // Añadir clase para animación de rebote
            fieldsetRef.current.classList.add("animating");
            setTimeout(() => {
                if (fieldsetRef.current) {
                    fieldsetRef.current.classList.remove("animating");
                }
            }, 450);
        }
        previousRef.current = cOption;
    };

    return (
        <fieldset className="language-switcher" ref={fieldsetRef}>
            <legend className="language-switcher__legend">{t.languageChanger.legend}</legend>

            <label className="language-switcher__option" title={t.languageChanger.esTitle}>
                <input
                    className="language-switcher__input"
                    type="radio"
                    name="language"
                    value="es"
                    c-option="1"
                    checked={language === "es"}
                    onChange={() => handleChange("es", "1")}
                />
                <span className="language-switcher__text">{t.languageChanger.es}</span>
            </label>

            <label className="language-switcher__option" title={t.languageChanger.enTitle}>
                <input
                    className="language-switcher__input"
                    type="radio"
                    name="language"
                    value="en"
                    c-option="2"
                    checked={language === "en"}
                    onChange={() => handleChange("en", "2")}
                />
                <span className="language-switcher__text">{t.languageChanger.en}</span>
            </label>
        </fieldset>
    );
}
