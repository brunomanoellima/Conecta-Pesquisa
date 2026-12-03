import { useEffect, useId, useRef, useState } from 'react';
import { FaArrowRight, FaBullhorn, FaChevronDown, FaClipboardList, FaCompass, FaPlus, FaPowerOff, FaRocket, FaUserCircle, FaUsers } from 'react-icons/fa';

export default function DashboardHeader({ user, page, onNavigate, onCreate, onSignOut }) {
  const [menu, setMenu] = useState(null);
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const id = useId();
  const isProfessor = user.role === 'docente';
  const inWorkspace = ['candidaturas', 'murais', 'equipes'].includes(page);

  useEffect(() => {
    if (!menu) return;
    const dismiss = (event) => {
      if (!rootRef.current.contains(event.target)) setMenu(null);
    };
    const escape = (event) => {
      if (event.key === 'Escape') {
        setMenu(null);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('keydown', escape);
    };
  }, [menu]);

  const toggle = (name, event) => {
    triggerRef.current = event.currentTarget;
    setMenu(menu === name ? null : name);
  };
  const go = (destination) => {
    setMenu(null);
    onNavigate(destination);
  };

  return (
    <header ref={rootRef} className="dashboard-header" data-home={page === 'inicio'}>
      <div className="dashboard-header__inner">
        <button className="brand-home" onClick={() => go('inicio')} aria-label="Conecta Pesquisa — voltar ao início">
          <FaRocket aria-hidden="true" />
          <span><span className="brand-home__name">Conecta <span>Pesquisa</span></span><span className="brand-home__tagline">Ciência. Pessoas. Impacto.</span></span>
        </button>

        <nav className="primary-navigation" aria-label="Navegação principal">
          <button onClick={() => go('inicio')} aria-current={page === 'inicio' ? 'page' : undefined}>Início</button>
          <button onClick={() => go('projetos')} aria-current={page === 'projetos' ? 'page' : undefined}><FaCompass aria-hidden="true" /> Explorar projetos</button>
        </nav>

        <div className="dashboard-header__actions">
          <div className="header-popover">
            <button className="workspace-trigger" data-active={inWorkspace} onClick={(event) => toggle('workspace', event)} aria-expanded={menu === 'workspace'} aria-controls={`${id}-workspace`}>
              <FaClipboardList aria-hidden="true" /><span>Meu espaço</span><FaChevronDown className="menu-chevron" data-open={menu === 'workspace'} aria-hidden="true" />
            </button>
            {menu === 'workspace' && (
              <nav id={`${id}-workspace`} className="header-dropdown workspace-dropdown" aria-label="Meu espaço">
                <div className="header-dropdown__intro"><span className="section-eyebrow">Meu espaço</span><p>Sua atividade na plataforma</p></div>
                <button onClick={() => go('candidaturas')} aria-current={page === 'candidaturas' ? 'page' : undefined}><span className="dropdown-icon"><FaClipboardList /></span><span><strong>{isProfessor ? 'Candidaturas recebidas' : 'Minhas candidaturas'}</strong><small>{isProfessor ? 'Avalie os interessados nos projetos' : 'Acompanhe suas inscrições'}</small></span><FaArrowRight className="dropdown-arrow" /></button>
                <button onClick={() => go(isProfessor ? 'equipes' : 'murais')} aria-current={['equipes', 'murais'].includes(page) ? 'page' : undefined}><span className="dropdown-icon">{isProfessor ? <FaUsers /> : <FaBullhorn />}</span><span><strong>{isProfessor ? 'Gestão de equipes' : 'Murais das equipes'}</strong><small>{isProfessor ? 'Gerencie membros e publique avisos' : 'Veja os avisos dos seus projetos'}</small></span><FaArrowRight className="dropdown-arrow" /></button>
              </nav>
            )}
          </div>

          <div className="header-popover">
            <button className="account-trigger" onClick={(event) => toggle('account', event)} aria-label="Abrir menu da conta" aria-expanded={menu === 'account'} aria-controls={`${id}-account`}>
              <FaUserCircle aria-hidden="true" /><span>{user.nome?.split(' ')[0] || 'Minha conta'}</span><FaChevronDown className="menu-chevron" data-open={menu === 'account'} aria-hidden="true" />
            </button>
            {menu === 'account' && (
              <div id={`${id}-account`} className="header-dropdown account-dropdown">
                <div className="header-dropdown__intro"><strong>{user.nome}</strong><p>{user.email}</p><small>{isProfessor ? 'Professor(a)' : 'Aluno(a)'}</small></div>
                {isProfessor ? <button onClick={() => { setMenu(null); onCreate(); }}><FaPlus /> Criar projeto</button> : <button onClick={() => go('perfil')}><FaUserCircle /> Meu perfil</button>}
                <button className="account-signout" onClick={onSignOut}><FaPowerOff /> Sair da conta</button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
