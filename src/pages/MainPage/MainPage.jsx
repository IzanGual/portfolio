import "./MainPage.css";
import { Link } from "react-router-dom";
import ThemeSwitcher from "../../components/ThemeSwitcher/ThemeSwitcher";
import DownloadCV from "../../components/DownloadCV/DownloadCV";
import Technologies from "../../components/Technologies/Technologies";
import Presentation from "../../components/Presentation/Presentation";
import LanguageChanger from "../../components/LanguageChanger/LanguageChanger";
import Linkedin from "../../components/Linkedin/Linkedin";
import Git from "../../components/Git/Git";
import Gmail from "../../components/Gmail/Gmail";
import YouTube from "../../components/YouTube/YouTube";
import Age from "../../components/Age/Age";
import Experience from "../../components/Experience/Experience";
import Projects from "../../components/Projects/Projects";
import Languages from "../../components/Languages/Languages";
import Weather from "../../components/Weather/Weather";
import Studies from "../../components/Studies/Studies";
import { useLanguage } from "../../context/LanguageContext";
import Discord from "../../components/Discord/Discord";

export default function MainPage() {
  const { t } = useLanguage();
  return (
    <div className="main-page">

      <div className="lg">
        <Presentation />
      </div>

      <div className="lg">

        <ThemeSwitcher />
      </div>

      <div className="lg">
        <LanguageChanger />
      </div>

      <Link to="/technologies" className="lg clickable" style={{ textDecoration: 'none', color: 'inherit' }}>
        <Technologies />
      </Link>

      <a className="lg clickable" href={t.cv.url} download>
        <DownloadCV />
      </a>

      <Link to="/projects" className="lg clickable" style={{ textDecoration: 'none', color: 'inherit' }}>
        <Projects />
      </Link>

      <a href="https://github.com/IzanGual" target="_blank" rel="noopener noreferrer" className="lg clickable" style={{ textDecoration: 'none', color: 'inherit' }}>
        <Git />
      </a>

      <div className="lg">
        <Experience />
      </div>

      <a
        href="https://mail.google.com/mail/?view=cm&to=izangualmart@gmail.com"
        target="_blank"
        rel="noopener noreferrer"
        className="lg clickable"
        style={{ textDecoration: 'none', color: 'inherit' }}
      >
        <Gmail />
      </a>

      <div className="lg">
        <Age />
      </div>



      <div className="lg">
        <Discord />
      </div>

      <a
        href="https://www.linkedin.com/in/izan-gual-martinez"
        target="_blank"
        rel="noopener noreferrer"
        className="lg clickable"
        style={{ textDecoration: 'none', color: 'inherit' }}
      >
        <Linkedin />
      </a>

      <a href="https://youtube.com/@izangualmart?si=MzUXKVkOTbPWX7BP" target="_blank" rel="noopener noreferrer" className="lg clickable" style={{ textDecoration: 'none', color: 'inherit' }}>
        <YouTube />
      </a>



      <div className="lg">
        <Weather />
      </div>



      <div className="lg">
        <Languages />
      </div>



      <div className="lg">
        <Studies />
      </div>




    </div>

  );
}
