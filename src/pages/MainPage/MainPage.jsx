import "./MainPage.css";
import ThemeSwitcher from "../../components/ThemeSwitcher/ThemeSwitcher";
import DownloadCV from "../../components/DownloadCV/DownloadCV";
import Technologies from "../../components/Technologies/Technologies";
import Presentation from "../../components/Presentation/Presentation";

export default function MainPage() {
  return (
    <div className="main-page">

      <div className="lg">
        <Presentation />
      </div>

      <div className="lg">

        <ThemeSwitcher />
      </div>

      <div className="lg">
        <h2>BLOQUE 3 Cambio de idioma 1 cuadro</h2>
      </div>

      <div className="lg">
        <Technologies />
      </div>

      <a className="lg clickable" href="/files/CV_IzanGualMartínez_ES.pdf" download>
        <DownloadCV />
      </a>

      <div className="lg">
        <h2>BLOQUE 6 Proyectos 2 cuadro</h2>
      </div>

      <div className="lg">
        <h2>BLOQUE 7 GITTTTTT, 2 cuadro</h2>
      </div>

      <div className="lg">
        <h2>BLOQUE 8 Años de experiencia, 1 cuadro</h2>
      </div>

      <div className="lg">
        <h2>BLOQUE 9 Gmail 1 cuadro</h2>
      </div>

      <div className="lg">
        <h2>BLOQUE 10 SPOTIFY 2 cuadro</h2>
      </div>

      <div className="lg">
        <h2>BLOQUE 11 Discord, 1 cuadro</h2>
      </div>

      <div className="lg">
        <h2>BLOQUE 12 Linkedin, 1 cuadro</h2>
      </div>

      <div className="lg">
        <h2>BLOQUE 13 Youtube, 1 cuadro</h2>
      </div>

      <div className="lg">
        <h2>BLOQUE 14 Tiempo AEMET, 2 cuadro</h2>
      </div>

      <div className="lg">
        <h2>BLOQUE 15 Idiomas, 1 cuadro</h2>
      </div>

      <div className="lg">
        <h2>BLOQUE 16 ESTUDIOS, 4 cuadro</h2>
      </div>




    </div>

  );
}
