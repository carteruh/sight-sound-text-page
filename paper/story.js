"use strict";
(() => {
    function previousAddress() {
        const params = new URLSearchParams(location.search);
        const selected = ['dataset', 'event', 'from', 'to', 'pair', 'clip', 'tab', 'direction', 'excludeRec', 'rank', 'result'];
        const name = location.hash.slice(1).split(':~:')[0];
        if (selected.some(k => params.has(k)) || (name && !document.getElementById(name))) {
            location.replace('explore.html' + location.search + location.hash);
            return true;
        }
        return false;
    }
    if (previousAddress())
        return;
    addEventListener('hashchange', previousAddress);
    function get(selector, ctor) {
        const item = document.querySelector(selector);
        if (!(item instanceof ctor))
            throw new Error('Missing story element ' + selector);
        return item;
    }
    const element = (id) => get('#' + id, HTMLElement);
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const unit = (n) => Math.min(1, Math.max(n, 0));
    function ease(t) {
        const a = unit(t);
        return a * a * (3 - 2 * a);
    }
    const shuffle = element('shuffle');
    const mix = get('#mix', HTMLButtonElement);
    const explain = element('explain-mix');
    const diagram = get('.diagram svg', SVGSVGElement);
    const groups = [0, 1].map(() => document.createElementNS('http://www.w3.org/2000/svg', 'path'));
    diagram.replaceChildren(...groups);
    let shuffled = false;
    let progress = 0;
    let task = 0;
    function links(amount) {
        progress = amount;
        groups.forEach((path, group) => {
            const positions = group === 0 ? [1, 2, 0] : [2, 0, 1];
            path.setAttribute('d', positions.map((end, i) => {
                const a = 50 + group * 300 + i * 100;
                const b = a + (end - i) * 100 * amount;
                return ['M', a, 0, 'C', a, 43, b, 37, b, 80].join(' ');
            }).join(' '));
        });
    }
    mix.addEventListener('click', () => {
        cancelAnimationFrame(task);
        shuffled = !shuffled;
        shuffle.classList.toggle('changed', shuffled);
        mix.textContent = shuffled ? 'Restore the original pairs' : 'Shuffle within recordings';
        explain.textContent = shuffled ? 'Sound 1 now points to video 2. Both still come from recording A.' :
            'Each sound points to its own video.';
        const target = Number(shuffled);
        const start = progress;
        const since = performance.now();
        function step(now) {
            const t = reduced.matches ? 1 : unit((now - since) / 680);
            links(start + ease(t) * (target - start));
            if (t < 1)
                task = requestAnimationFrame(step);
        }
        step(since);
    });
    links(0);
    mix.hidden = false;
    const seek = get('#seek', HTMLInputElement);
    const duration = Number(seek.max);
    const sound = get('#sound', HTMLAudioElement);
    const play = get('#play', HTMLButtonElement);
    const mute = get('#mute', HTMLButtonElement);
    const icon = get('#play path', SVGPathElement);
    const action = get('#play span', HTMLElement);
    const voice = get('#mute span', HTMLElement);
    const subtitle = element('subtitle');
    const message = element('media-error');
    const chapter = element('chapter');
    const time = element('time');
    const images = Array.from(document.querySelectorAll('.choices video'));
    const advance = get('#advance', SVGRectElement);
    const scenes = [element('lid'), element('ranking'), element('setting'), element('averages')];
    const slots = Array.from({ length: 16 }, (_, i) => {
        const slot = document.createElement('span');
        slot.textContent = String(i + 1);
        return slot;
    });
    element('positions').replaceChildren(...slots);
    const count = get('.equation', HTMLElement);
    const rival = element('rival');
    const lengthLabel = get('#rival span', HTMLElement);
    const condition = element('source-label');
    const rows = Array.from(document.querySelectorAll('.bar-row > div'));
    const directions = [
        '01  ·  Field example', '02  ·  Reading a rank', '03  ·  A harder test', '04  ·  EPIC-Contact',
    ];
    const copy = [
        [0, subtitle.textContent],
        [0.001, 'Listen to the lid clink. We gave the model the sound alone and asked it to rank 16 silent videos.'],
        [3.25, 'The top three all show the same pot. Watch the stick in the first two videos.'],
        [6.5, 'The lid was lifted and put back. Only the third video shows the right action.'],
        [10.5, 'Two videos rank ahead of the true one. It beats the other 13.'],
        [13.7, 'That’s an 86.7% win rate, even though the model’s first choice was wrong.'],
        [17.7, 'Now imagine a two-second sound. A video twice as long is easy to rule out.'],
        [22.5, 'Keep the true pair. Choose a different action from the same recording, almost as long.'],
        [27.5, 'We tried both searches on the same 263 kitchen contacts. A guess wins half the time.'],
        [31.5, 'The correct video beats 72% of all alternatives. Against the harder choices it beats 55.6%.'],
        [36.1, 'To test for the exact action, report both searches. The alternatives change what a win means.'],
    ];
    let playing = false;
    let position = 0;
    let base = 0;
    let frame = 0;
    let waitStart = 0;
    let soFar = -1;
    let hasError = false;
    function put(where, text) {
        if (where.textContent !== text)
            where.textContent = text;
    }
    function notice() {
        hasError = true;
        message.hidden = false;
        put(message, 'Some media could not play. The example is described just below the film.');
    }
    function syncVideo(v) {
        if (!Number.isFinite(v.duration))
            return;
        const elapsed = position - 3.25;
        const moving = elapsed >= 0 && elapsed < v.duration && position < 6.5;
        const desired = moving ? elapsed : Number(v.dataset.still);
        const live = playing && moving;
        if (!live && !v.paused)
            v.pause();
        if (Math.abs(v.currentTime - desired) > (live && !v.paused ? 0.13 : 0.001))
            v.currentTime = desired;
        if (live && v.paused && !hasError) {
            v.muted = true;
            void v.play().catch((err) => {
                if (!(err instanceof DOMException && err.name === 'AbortError'))
                    notice();
            });
        }
    }
    for (const v of images) {
        v.muted = true;
        v.addEventListener('loadedmetadata', () => { syncVideo(v); });
        v.addEventListener('error', notice);
        if (v.error)
            notice();
    }
    sound.addEventListener('error', notice);
    const stamp = (t) => '0:' + String(Math.floor(t)).padStart(2, '0');
    function render(t) {
        position = t;
        const part = t < 10.5 ? 0 : t < 17.7 ? 1 : t < 27.5 ? 2 : 3;
        if (part !== soFar) {
            scenes.forEach((scene, i) => { scene.hidden = part !== i; });
            chapter.textContent = directions[part] ?? '';
            soFar = part;
        }
        for (let i = copy.length - 1; i >= 0; i--) {
            const line = copy[i];
            if (line && t >= line[0]) {
                put(subtitle, line[1]);
                break;
            }
        }
        if (part === 0) {
            advance.setAttribute('width', String(640 * unit(t / 2.90)));
            element('lid').classList.toggle('reveal', t >= 6.5);
        }
        else if (part === 1) {
            slots.forEach((slot, i) => {
                const a = reduced.matches ? 1 : ease((t - 10.5 - i * 0.1) / .38);
                slot.style.opacity = String(.15 + .85 * a);
                slot.style.transform = 'translateY(' + String(28 * (1 - a)) + '%)';
            });
            count.style.opacity = String(reduced.matches ? Number(t >= 13.5) : ease((t - 13.08) / .62));
        }
        else if (part === 2) {
            const a = reduced.matches ? Number(t >= 22.5) : ease((t - 22.5) / .83);
            rival.style.width = String(100 - 48 * a) + '%';
            put(lengthLabel, a === 0 ? '4.00 s' : a === 1 ? '2.08 s' : '…');
            put(condition, t < 22.5 ? 'Different recording' : 'Same recording');
        }
        else {
            rows.forEach((bar, i) => {
                const a = reduced.matches ? Number(t >= 28 + i * 3.4) : ease((t - 28 - i * 3.4) / 1.05);
                bar.style.width = String((i === 0 ? 72 : 55.6) * a) + '%';
                const number = bar.querySelector('b');
                if (number)
                    number.style.opacity = String(unit(5 * a - 4));
            });
        }
        if (part === 0 || images.some(v => !v.paused))
            images.forEach(syncVideo);
        if (t >= 2.92 && !sound.paused)
            sound.pause();
        put(time, stamp(t) + ' / ' + stamp(duration));
        seek.value = String(t);
        seek.setAttribute('aria-valuetext', String(Math.floor(t)) + ' of 40 seconds. ' + chapter.textContent);
    }
    function controls() {
        const label = playing ? 'Pause' : position === duration ? 'Replay' : position === 0 ? 'Play' : 'Resume';
        put(action, label);
        put(voice, sound.muted ? 'Muted' : 'Sound on');
        play.setAttribute('aria-label', label + ' 40-second explanation' + (position === 0 && !sound.muted ? ' with sound' : ''));
        mute.setAttribute('aria-label', sound.muted ? 'Muted' : 'Sound on');
        mute.setAttribute('aria-pressed', String(!sound.muted));
        icon.setAttribute('d', playing ? 'M4 3h4v14H4ZM12 3h4v14h-4Z' : 'M5 3 17 10 5 17Z');
    }
    function pause() {
        playing = false;
        cancelAnimationFrame(frame);
        sound.pause();
        images.forEach(v => { v.pause(); });
        controls();
    }
    function tick(now) {
        if (!playing)
            return;
        const next = Math.min(duration, Math.max(position, (now - base) / 1000));
        if (position < 2.9 && !sound.muted && !sound.paused && !sound.ended && !hasError && next > sound.currentTime + .09) {
            if (!waitStart)
                waitStart = now;
            if (now - waitStart < 4500) {
                base = now - sound.currentTime * 1000;
                frame = requestAnimationFrame(tick);
                return;
            }
            notice();
        }
        else
            waitStart = 0;
        render(next);
        if (next >= duration)
            pause();
        else
            frame = requestAnimationFrame(tick);
    }
    function listen() {
        if (!playing || sound.muted || position >= 2.9)
            return;
        sound.currentTime = position;
        void sound.play().catch((err) => {
            if (!(err instanceof DOMException && err.name === 'AbortError'))
                notice();
        });
    }
    play.addEventListener('click', () => {
        if (playing) {
            pause();
            return;
        }
        if (position >= duration)
            render(0);
        base = performance.now() - position * 1000;
        playing = true;
        waitStart = 0;
        controls();
        listen();
        frame = requestAnimationFrame(tick);
    });
    mute.addEventListener('click', () => {
        sound.muted = !sound.muted;
        if (sound.muted)
            sound.pause();
        else
            listen();
        controls();
    });
    seek.addEventListener('input', () => {
        pause();
        render(seek.valueAsNumber);
        controls();
    });
    document.addEventListener('visibilitychange', () => { if (document.hidden)
        pause(); });
    addEventListener('pagehide', pause);
    render(0);
    controls();
    element('playback').hidden = false;
})();
