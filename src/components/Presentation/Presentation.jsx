import './Presentation.css'

export default function Presentation() {
    return (
        <div className="presentation">
            <div className="presentation__image-container">
                <div className="presentation__image-placeholder">
                    <span>Foto</span>
                </div>
            </div>
            <div className="presentation__content">
                <h1 className="presentation__title">Hola soy Izan Gual</h1>
                <p className="presentation__text">
                    Soy desarrollador web fullstak, que domino las automatizaciones no code como n8n y make y además estoy especializado en IA y Big Data en Castellón
                </p>
            </div>
        </div>
    )
}
