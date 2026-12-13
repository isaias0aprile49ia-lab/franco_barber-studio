'use client';
import { useEffect, useState } from 'react';
import Image from 'next/image';
import { getShopBarbers, SHOP_EVENT } from '../lib/store';
import Reveal from './Reveal';
import styles from './Team.module.css';

export default function Team() {
  const [team, setTeam] = useState([]);

  // Barbieri della sede scelta: si aggiornano quando il cliente cambia sede
  useEffect(() => {
    const load = () => getShopBarbers().then(setTeam);
    const onVisible = () => { if (document.visibilityState === 'visible') load(); };
    load();
    window.addEventListener(SHOP_EVENT, load);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.removeEventListener(SHOP_EVENT, load);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  return (
    <section id="equipo" className={`section ${styles.team}`} aria-labelledby="team-title">
      <div className="container">
        <Reveal>
          <p className="section-label">Chi siamo</p>
          <h2 id="team-title" className="section-title">I Nostri Barbieri</h2>
          <div className="divider" />
        </Reveal>

        <div className={styles.grid}>
          {team.map((member, i) => (
            <Reveal key={member.id} as="article" className={styles.card} delay={i * 120}>
              <div className={styles.imageWrap}>
                {member.image ? (
                  <Image
                    src={member.image}
                    alt={`Foto di ${member.name}`}
                    fill
                    sizes="(max-width: 768px) 100vw, 33vw"
                    className={styles.image}
                  />
                ) : (
                  <div className={styles.image} style={{ background: member.color ? `${member.color}22` : '#e0ded9' }} />
                )}
                <div className={styles.imageOverlay} aria-hidden="true" />
              </div>
              <div className={styles.info}>
                <div>
                  <h3 className={styles.name}>{member.name}</h3>
                  {member.role && <p className={styles.role}>{member.role}</p>}
                </div>
                {member.bio && <p className={styles.bio}>{member.bio}</p>}
                {Array.isArray(member.specialties) && member.specialties.length > 0 && (
                  <ul className={styles.specialties}>
                    {member.specialties.map((s) => (
                      <li key={s} className={styles.specialty}>{s}</li>
                    ))}
                  </ul>
                )}
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
