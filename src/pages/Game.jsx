import CronoImg from "../assets/Image/cronometro.webp";
import { useState, useEffect, useRef } from "react";
import gameData from "../gameData";
import Header from "../components/Header";
import alarm from "../assets/sounds/alarm.mp3";
import { useScrollTop } from "../hooks/useScrollTop";

let audioContext = null;

const getAudioContext = () => {
  if (!audioContext) {
    audioContext = new (window.AudioContext || window.webkitAudioContext)();
  }
  return audioContext;
};

const playBellSound = () => {
  try {
    const ctx = getAudioContext();
    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(ctx.destination);

    oscillator.frequency.value = 1200;
    oscillator.type = 'sine';

    gainNode.gain.setValueAtTime(0.4, ctx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3);

    oscillator.start(ctx.currentTime);
    oscillator.stop(ctx.currentTime + 0.3);
  } catch (e) {
    console.log('Som desativado');
  }
};

const playTickSound = () => {
  try {
    const ctx = getAudioContext();
    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(ctx.destination);

    oscillator.frequency.value = 800;
    oscillator.type = 'sine';

    gainNode.gain.setValueAtTime(0.3, ctx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.1);

    oscillator.start(ctx.currentTime);
    oscillator.stop(ctx.currentTime + 0.1);
  } catch (e) {
    console.log('Som desativado');
  }
};

const playTimeUpSound = () => {
  try {
    const ctx = getAudioContext();
    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(ctx.destination);

    oscillator.frequency.setValueAtTime(600, ctx.currentTime);
    oscillator.frequency.linearRampToValueAtTime(400, ctx.currentTime + 0.3);
    oscillator.type = 'sine';

    gainNode.gain.setValueAtTime(0.5, ctx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3);

    oscillator.start(ctx.currentTime);
    oscillator.stop(ctx.currentTime + 0.3);
  } catch (e) {
    console.log('Som desativado');
  }
};

export default function Game({ profileName, onGameEnd, onLogout, onMenu, selectedScenario = 0, onHome }) {
  useScrollTop();
  const [time, setTime] = useState(120);
  const [scenarioIndex, setScenarioIndex] = useState(0);
  const [displayedText, setDisplayedText] = useState("");
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speechMessage, setSpeechMessage] = useState("");
  const [scores, setScores] = useState({
    comunicacao: 0,
    cooperacao: 0,
    lideranca: 0,
    tomada_decisao: 0,
    consciencia_situacional: 0,
  });
  const nextCalledRef = useRef(false);
  const choicesRef = useRef([]);
  const timerPlaceholderRef = useRef(null);
  const [isTimerFloating, setIsTimerFloating] = useState(false);

  const cenarioKey = ['cenario1', 'cenario2', 'cenario3', 'cenario4'][selectedScenario];
  const scenarioData = gameData[0][cenarioKey];
  const fase = scenarioData[scenarioIndex];

  useEffect(() => {
    const placeholder = timerPlaceholderRef.current;
    if (!placeholder) return;

    const observer = new IntersectionObserver(([entry]) => {
      setIsTimerFloating(entry.intersectionRatio < 1);
    }, { threshold: 1 });

    observer.observe(placeholder);
    return () => observer.disconnect();
  }, [scenarioIndex]);

  const handleOptionClick = (optionIndex, buttonElement) => {
    // Toca som de sino
    playBellSound();

    // Adiciona animação ao botão
    if (buttonElement) {
      buttonElement.classList.add('game__option--clicked');
    }

    // Desabilita cliques nos botões
    const allButtons = document.querySelectorAll('.game__option');
    allButtons.forEach(btn => btn.disabled = true);

    // Aguarda um pouco e então processa a opção
    setTimeout(() => {
      const selectedOption = fase.opcoes[optionIndex];
      choicesRef.current = [
        ...choicesRef.current,
        {
          titulo: fase.title,
          descricao: fase.descricao,
          texto: selectedOption.texto,
          justificativa: selectedOption.justificativa || '',
          notech: selectedOption.notech || {},
        },
      ];
      if (selectedOption.notech) {
        setScores(prev => ({
          comunicacao: prev.comunicacao + (selectedOption.notech.comunicacao || 0),
          cooperacao: prev.cooperacao + (selectedOption.notech.cooperacao || 0),
          lideranca: prev.lideranca + (selectedOption.notech.lideranca || 0),
          tomada_decisao: prev.tomada_decisao + (selectedOption.notech.tomada_decisao || 0),
          consciencia_situacional: prev.consciencia_situacional + (selectedOption.notech.consciencia_situacional || 0),
        }));
      }
      handleNextScenario();
    }, 700);
  };

  const handleNextScenario = () => {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
    setSpeechMessage("");

    if (scenarioIndex === scenarioData.length - 1) {
      const finalScores = {
        comunicacao: parseFloat((scores.comunicacao / scenarioData.length).toFixed(1)),
        cooperacao: parseFloat((scores.cooperacao / scenarioData.length).toFixed(1)),
        lideranca: parseFloat((scores.lideranca / scenarioData.length).toFixed(1)),
        tomada_decisao: parseFloat((scores.tomada_decisao / scenarioData.length).toFixed(1)),
        consciencia_situacional: parseFloat((scores.consciencia_situacional / scenarioData.length).toFixed(1)),
      };
      onGameEnd(finalScores, choicesRef.current);
      return;
    }
    setScenarioIndex(prev => {
      const nextIndex = prev + 1;
      if (nextIndex < scenarioData.length) {
        return nextIndex;
      }
      return prev;
    });
  };

  const playAlarm = () => {
    const audio = new Audio(alarm);
    audio.play();
  };

  const handleReadAloud = () => {
    if (!("speechSynthesis" in window) || !("SpeechSynthesisUtterance" in window)) {
      setSpeechMessage("Seu navegador não oferece suporte à leitura por voz.");
      return;
    }

    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      setSpeechMessage("");
      return;
    }

    const readingText = `${fase.descricao}. ${fase.opcoes
      .map((opcao) => opcao.texto)
      .join(". ")}`;
    const utterance = new SpeechSynthesisUtterance(readingText);
    utterance.lang = "pt-BR";
    utterance.rate = 1.2;
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = (event) => {
      setIsSpeaking(false);
      if (event.error !== "canceled" && event.error !== "interrupted") {
        setSpeechMessage("Não foi possível concluir a leitura por voz.");
      }
    };

    setSpeechMessage("");
    setIsSpeaking(true);
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
  };

  useEffect(() => {
    nextCalledRef.current = false;
    setTime(300);
    setDisplayedText("");
  }, [scenarioIndex]);

  useEffect(() => () => {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  }, [scenarioIndex]);

  useEffect(() => {
    if (!fase.descricao) return;

    let index = 0;
    const interval = setInterval(() => {
      if (index <= fase.descricao.length) {
        setDisplayedText(fase.descricao.slice(0, index));
        index++;
      } else {
        clearInterval(interval);
      }
    }, 20);

    return () => clearInterval(interval);
  }, [fase.descricao, scenarioIndex]);

  useEffect(() => {
    const timer = setInterval(() => {
      setTime(prev => {
        if (prev <= 1 && !nextCalledRef.current) {
          nextCalledRef.current = true;
          clearInterval(timer);
          playTimeUpSound();
          setTimeout(() => {
            if (scenarioIndex === scenarioData.length - 1) {
              const finalScores = {
                comunicacao: parseFloat((scores.comunicacao / scenarioData.length).toFixed(1)),
                cooperacao: parseFloat((scores.cooperacao / scenarioData.length).toFixed(1)),
                lideranca: parseFloat((scores.lideranca / scenarioData.length).toFixed(1)),
                tomada_decisao: parseFloat((scores.tomada_decisao / scenarioData.length).toFixed(1)),
                consciencia_situacional: parseFloat((scores.consciencia_situacional / scenarioData.length).toFixed(1)),
              };
              onGameEnd(finalScores, choicesRef.current);
            } else {
              handleNextScenario();
            }
          }, 500);
          return 0;
        }
        if (prev <= 30 && prev > 0) playTickSound ();
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [scenarioIndex, scores, onGameEnd]);  

  return (
    <div>
    <Header profileName={profileName} onLogout={onLogout} onHome={onHome} />
            <main>
              <section className='game'>
                <div className="game__scenario" key={scenarioIndex}>
                <div className='game__container'> 
                <div className="game__timer">
                  <p className='game__text'>{fase.subtitle}</p>
                  <h2 className='game__title'>{fase.title}</h2>
                </div>
                <div className="game__header">
                <div ref={timerPlaceholderRef} className="timer__placeholder">
                  <div className={`timer__controls${isTimerFloating ? " timer__controls--floating" : ""}`}>
                    <div className="timer__circle">
                      <div className="timer__countdown">
                        <img className="timer__img" src={CronoImg} alt="" />
                        <span className="timer__text">{time}s</span>
                      </div>
                    </div>
                    <button
                      className="game__speech-button"
                      type="button"
                      onClick={handleReadAloud}
                      aria-label={isSpeaking ? "Parar leitura da situação e opções" : "Ler situação e opções"}
                      title={isSpeaking ? "Parar leitura" : "Ler situação e opções"}
                    >
                      {isSpeaking ? "■ Parar" : "🔊 Ler"}
                    </button>
                  </div>
                </div>
                  <button className='game__button' onClick={onMenu}>☰ Menu</button>
                  </div>
                </div>
                {speechMessage && <p className="game__speech-message" role="status">{speechMessage}</p>}
                <div className='game__screen'>
                <div className='game__decision'>
                <div className='game__description'>
                  <img className='game__description-img' src={fase.image} alt="Imagem do Game" />
                  <p className='game__description-text'>{displayedText}</p>
                </div>
                <div className='game__options'>
                  <button className='game__option' onClick={(e) => handleOptionClick(0, e.currentTarget)}>{fase.opcoes[0].texto}</button>
                  <button className='game__option' onClick={(e) => handleOptionClick(1, e.currentTarget)}>{fase.opcoes[1].texto}</button>
                  <button className='game__option' onClick={(e) => handleOptionClick(2, e.currentTarget)}>{fase.opcoes[2].texto}</button>
                </div>
                </div>
                </div>
                <div className='tip__container'>
                <p className='tip'>ⓘ Dica: Não existe decisão perfeita. Existe decisão consciente.</p>
                </div>
                </div>
              </section>
            </main>
    </div>
  );
}