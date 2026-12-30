'use client';

import { useEffect, useRef } from 'react';
import Pic from './Pic';
import { isCalm } from '@/lib/site/crew';

const HIT = 3.75; // the second at which the kick lands

/**
 * A fighter walks in, throws a roundhouse towards the words and lands in guard; the lamps flash and the founder
 * stands there. It plays again on every return. Without film (failed or reduced motion) the founder is simply there.
 */
export default function FounderFilm() {
  const root = useRef<HTMLDivElement>(null);
  const film = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (isCalm()) return;
    const el = root.current!;
    const video = film.current!;
    let loading: Promise<void> | undefined;
    let url = '';
    let here = false;
    let gone = false;

    const show = (...names: string[]) => {
      el.classList.remove('wait', 'act', 'hit', 'pose');
      el.classList.add(...names);
    };
    const load = () =>
      (loading ??= fetch(`/assets/tk/kick.${video.canPlayType('video/mp4; codecs="avc1.640028"') ? 'mp4' : 'webm'}`)
        .then((r) => (r.ok ? r.blob() : Promise.reject(new Error('no film'))))
        .then(
          (blob) =>
            new Promise<void>((resolve, reject) => {
              if (gone) return reject(new Error('left the page'));
              video.oncanplay = () => resolve();
              video.onerror = () => reject(new Error('film cannot be played'));
              video.src = url = URL.createObjectURL(blob);
              video.load();
            }),
        ));
    const enter = async () => {
      here = true;
      try {
        await Promise.race([load(), new Promise((_, no) => window.setTimeout(() => no(new Error('slow film')), 2500))]);
        if (!here || gone) return;
        video.currentTime = 0;
        video.playbackRate = 1.4;
        await video.play();
        show('act');
        watch();
      } catch {
        if (here && !gone) show('hit', 'pose');
      }
    };
    // every frame, so that the words land exactly with the kick
    const watch = () => {
      if (!here || gone) return;
      if (video.currentTime >= HIT) el.classList.add('hit');
      else requestAnimationFrame(watch);
    };
    video.onended = () => {
      if (here) show('hit', 'pose');
    };

    show('wait');
    const near = new IntersectionObserver(([e]) => void (e.isIntersecting && load().catch(() => {})), {
      rootMargin: '1200px 0px',
    });
    const seen = new IntersectionObserver(
      ([e]) => {
        if (e.intersectionRatio >= 0.45) {
          if (!here) void enter();
        } else if (!e.isIntersecting && here) {
          here = false;
          video.pause();
          show('wait');
        }
      },
      { threshold: [0, 0.45] },
    );
    near.observe(el);
    seen.observe(el);
    return () => {
      gone = true;
      near.disconnect();
      seen.disconnect();
      video.onended = video.oncanplay = video.onerror = null;
      video.pause();
      if (url) URL.revokeObjectURL(url);
    };
  }, []);

  return (
    <div className="master" ref={root}>
      <div className="set" aria-hidden="true">
        <div className="wall" />
        <i className="lamp a" />
        <i className="lamp b" />
        <div className="walk">
          <Pic className="cast" src="/assets/tk/master.webp" />
          <Pic src="/assets/tk/master.webp" />
        </div>
        <video ref={film} muted playsInline disablePictureInPicture />
        <i className="mist" />
        <i className="snap" />
      </div>
      <div className="in">
        <div className="t">
          <blockquote>
            “Taekwondo is not just a sport — it’s a discipline, a mindset, and a lifestyle. I aim to create champions of
            life, not just the mat.”
          </blockquote>
          <cite>Master Muhammad Asif Ali Nadir, founder</cite>
        </div>
      </div>
    </div>
  );
}
