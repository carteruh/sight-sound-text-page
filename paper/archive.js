// Methods, Pinned Source Code Links, 18 Source-Verified BibTeX Citations & Cite Modal (ZERO Legacy Archive).
import { esc, fmtWhen } from './app.js';

let bibTab = 'methods';

const BIB_GROUPS = [
  {
    id: 'methods',
    title: 'PRH & Alignment Methodology',
    entries: [
      {
        key: 'schnaus2026rosetta',
        label: 'Unpaired Rosetta (GeoWarP)',
        shortCite: 'Schnaus et al., 2026',
        url: 'https://arxiv.org/abs/2610.09411',
        bibtex: "@article{schnaus2026rosetta,\n  title   = {Shared Geometry as a Rosetta Stone: Cross-Modal Alignment Without Paired Data},\n  author  = {Schnaus, Dominik and Dag{\\`e}s, Thomas and Cremers, Daniel and Wang, Xi and Isola, Phillip},\n  journal = {arXiv preprint arXiv:2610.09411},\n  year    = {2026},\n  url     = {https://arxiv.org/abs/2610.09411}\n}",
      },
      {
        key: 'cheng2026platoskey',
        label: "Plato's Key",
        shortCite: 'Cheng et al., Hazy Research 2026',
        url: 'https://hazyresearch.stanford.edu/blog/2026-11-25-platos-key',
        bibtex: "@misc{cheng2026platoskey,\n  title        = {Plato's Key},\n  author       = {Cheng, Vivien and Liu, Jerry and Yau, Morris and R{\\'e}, Chris},\n  howpublished = {Hazy Research Blog, Stanford University},\n  month        = nov,\n  year         = {2026},\n  url          = {https://hazyresearch.stanford.edu/blog/2026-11-25-platos-key}\n}",
      },
      {
        key: 'balestriero2026prh',
        label: 'PRH Proof (JEPAs)',
        shortCite: 'Balestriero & LeCun, 2026',
        url: 'https://github.com/galilai-group/prh-proof',
        bibtex: "@article{balestriero2026prh,\n  title  = {Proving and Improving the Platonic Representation Hypothesis with {JEPAs}},\n  author = {Balestriero, Randall and LeCun, Yann},\n  year   = {2026},\n  url    = {https://github.com/galilai-group/prh-proof}\n}",
      },
      {
        key: 'huh2024platonic',
        label: 'Platonic Representation Hypothesis',
        shortCite: 'Huh et al., ICML 2024',
        url: 'https://arxiv.org/abs/2405.07987',
        bibtex: "@inproceedings{huh2024platonic,\n  title     = {The Platonic Representation Hypothesis},\n  author    = {Huh, Minyoung and Cheung, Brian and Wang, Tongzhou and Isola, Phillip},\n  booktitle = {Proceedings of the 41st International Conference on Machine Learning (ICML)},\n  year      = {2024},\n  url       = {https://arxiv.org/abs/2405.07987}\n}",
      },
      {
        key: 'kornblith2019similarity',
        label: 'Centered Kernel Alignment (CKA)',
        shortCite: 'Kornblith et al., ICML 2019',
        url: 'https://arxiv.org/abs/1905.00414',
        bibtex: "@inproceedings{kornblith2019similarity,\n  title     = {Similarity of Neural Network Representations Revisited},\n  author    = {Kornblith, Simon and Norouzi, Mohammad and Lee, Honglak and Hinton, Geoffrey},\n  booktitle = {Proceedings of the 36th International Conference on Machine Learning (ICML)},\n  pages     = {3519--3529},\n  year      = {2019},\n  url       = {https://arxiv.org/abs/1905.00414}\n}",
      },
    ],
  },
  {
    id: 'encoders',
    title: 'Frozen Encoders & Comparators',
    entries: [
      {
        key: 'murlabadia2026vjepa2_1',
        label: 'V-JEPA 2.1 (Video)',
        shortCite: 'Mur-Labadia et al., 2026',
        url: 'https://arxiv.org/abs/2603.14482',
        bibtex: "@article{murlabadia2026vjepa2_1,\n  title   = {{V-JEPA 2.1}: Unlocking Dense Features in Video Self-Supervised Learning},\n  author  = {Mur-Labadia, Lorenzo and Muckley, Matthew and Bar, Amir and Assran, Mahmoud and Sinha, Koustuv and Rabbat, Michael and LeCun, Yann and Ballas, Nicolas and Bardes, Adrien},\n  journal = {arXiv preprint arXiv:2603.14482},\n  year    = {2026},\n  url     = {https://arxiv.org/abs/2603.14482}\n}",
      },
      {
        key: 'assran2025vjepa2',
        label: 'V-JEPA 2 (Video Foundation)',
        shortCite: 'Assran et al., 2025',
        url: 'https://arxiv.org/abs/2506.09985',
        bibtex: "@article{assran2025vjepa2,\n  title   = {{V-JEPA 2}: Self-Supervised Video Models Enable Understanding, Prediction and Planning},\n  author  = {Assran, Mahmoud and Bardes, Adrien and Fan, David and Garrido, Quentin and Howes, Russell and Komeili, Mojtaba and Muckley, Matthew and Rizvi, Ammar and Roberts, Claire and Sinha, Koustuv and Zholus, Artem and others},\n  journal = {arXiv preprint arXiv:2506.09985},\n  year    = {2025},\n  url     = {https://arxiv.org/abs/2506.09985}\n}",
      },
      {
        key: 'chen2024eat',
        label: 'EAT-base & EAT-Large (Audio SSL)',
        shortCite: 'Chen et al., IJCAI 2024',
        url: 'https://arxiv.org/abs/2401.03497',
        bibtex: "@inproceedings{chen2024eat,\n  title     = {{EAT}: Self-Supervised Pre-Training with Efficient Audio Transformer},\n  author    = {Chen, Wenxi and Liang, Yuzhe and Ma, Ziyang and Zheng, Zhisheng and Chen, Xie},\n  booktitle = {Proceedings of the Thirty-Third International Joint Conference on Artificial Intelligence (IJCAI)},\n  year      = {2024},\n  url       = {https://arxiv.org/abs/2401.03497}\n}",
      },
      {
        key: 'alex2025sslam',
        label: 'SSLAM (Polyphonic Audio SSL)',
        shortCite: 'Alex et al., ICLR 2025',
        url: 'https://openreview.net/forum?id=odU59TxdiB',
        bibtex: "@inproceedings{alex2025sslam,\n  title     = {{SSLAM}: Enhancing Self-Supervised Models with Audio Mixtures for Polyphonic Soundscapes},\n  author    = {Alex, Tony and Atito, Sara and Mustafa, Armin and Awais, Muhammad and Jackson, Philip J. B.},\n  booktitle = {The Thirteenth International Conference on Learning Representations (ICLR)},\n  year      = {2025},\n  url       = {https://openreview.net/forum?id=odU59TxdiB}\n}",
      },
      {
        key: 'dinkel2026dashengtokenizer',
        label: 'DashengTokenizer (Audio-LLM-Aligned Comparator)',
        shortCite: 'Dinkel et al., 2026',
        url: 'https://arxiv.org/abs/2602.23765',
        bibtex: "@article{dinkel2026dashengtokenizer,\n  title   = {{DashengTokenizer}: One Layer Is Enough for Unified Audio Understanding and Generation},\n  author  = {Dinkel, Heinrich and Sun, Xingwei and Li, Gang and Mei, Jiahao and Niu, Yadong and Liu, Jizhong and Li, Xiyang and Liao, Yifan and Zhou, Jiahao and Zhang, Junbo and Luan, Jian},\n  journal = {arXiv preprint arXiv:2602.23765},\n  year    = {2026},\n  url     = {https://arxiv.org/abs/2602.23765}\n}",
      },
      {
        key: 'dinkel2025midashenglm',
        label: 'MiDashengLM-7B (DashengTokenizer Backbone)',
        shortCite: 'Dinkel et al., 2025',
        url: 'https://arxiv.org/abs/2508.03983',
        bibtex: "@article{dinkel2025midashenglm,\n  title   = {{MiDashengLM}: Efficient Audio Understanding with General Audio Captions},\n  author  = {Dinkel, Heinrich and Li, Gang and Liu, Jizhong and Luan, Jian and Niu, Yadong and Sun, Xingwei and Wang, Tianzi and Xiao, Qiyang and Zhang, Junbo and Zhou, Jiahao},\n  journal = {arXiv preprint arXiv:2508.03983},\n  year    = {2025},\n  url     = {https://arxiv.org/abs/2508.03983}\n}",
      },
      {
        key: 'wu2023clap',
        label: 'LAION-CLAP (Audio–Language Comparator)',
        shortCite: 'Wu et al., ICASSP 2023',
        url: 'https://arxiv.org/abs/2211.06687',
        bibtex: "@inproceedings{wu2023clap,\n  title     = {Large-Scale Contrastive Language-Audio Pretraining with Feature Fusion and Keyword-to-Caption Augmentation},\n  author    = {Wu, Yusong and Chen, Ke and Zhang, Tianyu and Hui, Yuchen and Nezhurina, Marianna and Berg-Kirkpatrick, Taylor and Dubnov, Shlomo},\n  booktitle = {IEEE International Conference on Acoustics, Speech and Signal Processing (ICASSP)},\n  year      = {2023},\n  url       = {https://arxiv.org/abs/2211.06687}\n}",
      },
      {
        key: 'yang2025qwen3',
        label: 'Qwen3-8B (Text)',
        shortCite: 'Yang et al., 2025',
        url: 'https://arxiv.org/abs/2505.09388',
        bibtex: "@article{yang2025qwen3,\n  title   = {{Qwen3} Technical Report},\n  author  = {Yang, An and Li, Anfeng and Yang, Baosong and Zhang, Beichen and Hui, Binyuan and Zheng, Bo and Yu, Bowen and Gao, Chang and Huang, Chengen and Lv, Chenxu and others},\n  journal = {arXiv preprint arXiv:2505.09388},\n  year    = {2025},\n  url     = {https://arxiv.org/abs/2505.09388}\n}",
      },
    ],
  },
  {
    id: 'datasets',
    title: 'Multimodal Datasets',
    entries: [
      {
        key: 'owens2016visually',
        label: 'Greatest Hits (Visually Indicated Sounds)',
        shortCite: 'Owens et al., CVPR 2016',
        url: 'https://arxiv.org/abs/1512.08512',
        bibtex: "@inproceedings{owens2016visually,\n  title     = {Visually Indicated Sounds},\n  author    = {Owens, Andrew and Isola, Phillip and McDermott, Josh and Torralba, Antonio and Adelson, Edward H. and Freeman, William T.},\n  booktitle = {Proceedings of the IEEE Conference on Computer Vision and Pattern Recognition (CVPR)},\n  year      = {2016},\n  url       = {https://arxiv.org/abs/1512.08512}\n}",
      },
      {
        key: 'zhao2018sound',
        label: 'MUSIC (The Sound of Pixels)',
        shortCite: 'Zhao et al., ECCV 2018',
        url: 'https://arxiv.org/abs/1804.03160',
        bibtex: "@inproceedings{zhao2018sound,\n  title     = {The Sound of Pixels},\n  author    = {Zhao, Hang and Gan, Chuang and Rouditchenko, Andrew and Vondrick, Carl and McDermott, Josh and Torralba, Antonio},\n  booktitle = {Proceedings of the European Conference on Computer Vision (ECCV)},\n  year      = {2018},\n  url       = {https://arxiv.org/abs/1804.03160}\n}",
      },
      {
        key: 'damen2022rescaling',
        label: 'EPIC-KITCHENS-100',
        shortCite: 'Damen et al., IJCV 2022',
        url: 'https://doi.org/10.1007/s11263-021-01531-2',
        bibtex: "@article{damen2022rescaling,\n  title   = {Rescaling Egocentric Vision: Collection, Pipeline and Challenges for {EPIC-KITCHENS-100}},\n  author  = {Damen, Dima and Doughty, Hazel and Farinella, Giovanni Maria and Furnari, Antonino and Kazakos, Evangelos and Ma, Jian and Moltisanti, Davide and Munro, Jonathan and Perrett, Toby and Price, Will and Wray, Michael},\n  journal = {International Journal of Computer Vision (IJCV)},\n  volume  = {130},\n  number  = {1},\n  pages   = {33--55},\n  year    = {2022},\n  doi     = {10.1007/s11263-021-01531-2}\n}",
      },
      {
        key: 'huh2023epicsounds',
        label: 'EPIC-SOUNDS',
        shortCite: 'Huh et al., ICASSP 2023',
        url: 'https://doi.org/10.1109/ICASSP49357.2023.10096198',
        bibtex: "@inproceedings{huh2023epicsounds,\n  title     = {{EPIC-SOUNDS}: A Large-Scale Dataset of Actions That Sound},\n  author    = {Huh, Jaesung and Chalk, Jacob and Kazakos, Evangelos and Damen, Dima and Zisserman, Andrew},\n  booktitle = {IEEE International Conference on Acoustics, Speech and Signal Processing (ICASSP)},\n  pages     = {1--5},\n  year      = {2023},\n  doi       = {10.1109/ICASSP49357.2023.10096198}\n}",
      },
      {
        key: 'grauman2022ego4d',
        label: 'Ego4D',
        shortCite: 'Grauman et al., CVPR 2022',
        url: 'https://arxiv.org/abs/2110.07058',
        bibtex: "@inproceedings{grauman2022ego4d,\n  title     = {{Ego4D}: Around the World in 3,000 Hours of Egocentric Video},\n  author    = {Grauman, Kristen and Westbury, Andrew and Byrne, Eugene and Chavis, Zachary and Furnari, Antonino and Girdhar, Rohit and Hamburger, Jackson and Jiang, Hao and Liu, Miao and Liu, Xingyu and others},\n  booktitle = {Proceedings of the IEEE/CVF Conference on Computer Vision and Pattern Recognition (CVPR)},\n  year      = {2022},\n  url       = {https://arxiv.org/abs/2110.07058}\n}",
      },
      {
        key: 'chen2024action2sound',
        label: 'Ego4DSounds (Action2Sound)',
        shortCite: 'Chen et al., ECCV 2024',
        url: 'https://arxiv.org/abs/2406.09272',
        bibtex: "@inproceedings{chen2024action2sound,\n  title     = {{Action2Sound}: Ambient-Aware Generation of Action Sounds from Egocentric Videos},\n  author    = {Chen, Changan and Peng, Puyuan and Baid, Ami and Xue, Zihui and Hsu, Wei-Ning and Harwath, David and Grauman, Kristen},\n  booktitle = {Proceedings of the European Conference on Computer Vision (ECCV)},\n  year      = {2024},\n  url       = {https://arxiv.org/abs/2406.09272}\n}",
      },
    ],
  },
];

function flashCopy(btn, text, origLabel) {
  if (!text) return;
  navigator.clipboard?.writeText(text).then(() => {
    btn.textContent = 'Copied!';
    setTimeout(() => { btn.textContent = origLabel; }, 1400);
  }).catch(() => {});
}

function renderBibSection() {
  const bibHost = document.getElementById('bibtex');
  if (!bibHost) return;
  const totalCount = BIB_GROUPS.reduce((a, g) => a + g.entries.length, 0);
  const visibleEntries = bibTab === 'all'
    ? BIB_GROUPS.flatMap((g) => g.entries)
    : (BIB_GROUPS.find((g) => g.id === bibTab)?.entries || BIB_GROUPS[0].entries);

  bibHost.innerHTML = `<div class="fig-card">
    <div class="fig-head">
      <div class="fig-title-wrap">
        <span class="fig-num">BibTeX · ${totalCount} Source-Verified Citations</span>
        <h3 class="fig-title">Citations for protocols, all 7 encoders, and all 4 datasets</h3>
        <p class="fig-subtitle">Checked directly against arXiv, OpenReview, official GitHub repositories, and publisher DOIs (no invented venue or arXiv ID for this observational companion).</p>
      </div>
      <div class="fig-export-bar">
        <button type="button" class="btn-sm" id="bib-copy-group">Copy Tab (${visibleEntries.length})</button>
        <button type="button" class="btn-sm" id="bib-copy-all">Copy All ${totalCount}</button>
      </div>
    </div>
    <div class="fig-controls">
      <div class="seg-group" role="group" aria-label="BibTeX category">
        ${BIB_GROUPS.map((g) => `<button type="button" class="seg-btn" data-bib-tab="${g.id}" aria-pressed="${bibTab === g.id}">${esc(g.title)} (${g.entries.length})</button>`).join('')}
        <button type="button" class="seg-btn" data-bib-tab="all" aria-pressed="${bibTab === 'all'}">All (${totalCount})</button>
      </div>
    </div>
    <div class="bib-grid">
      ${visibleEntries.map((e) => `<div class="bib-block">
        <div class="bib-head">
          <span>${esc(e.label)} <small style="font-weight:400;color:var(--muted)">· <a href="${esc(e.url)}" target="_blank" rel="noopener">${esc(e.shortCite)}</a></small></span>
          <button type="button" class="btn-sm" data-copy-bib="bib-${esc(e.key)}">Copy BibTeX</button>
        </div>
        <pre class="bib-pre" id="bib-${esc(e.key)}">${esc(e.bibtex)}</pre>
      </div>`).join('')}
    </div>
  </div>`;

  bibHost.querySelectorAll('[data-bib-tab]').forEach((b) => b.addEventListener('click', () => {
    bibTab = b.dataset.bibTab;
    renderBibSection();
  }));
  bibHost.querySelectorAll('[data-copy-bib]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const txt = document.getElementById(btn.dataset.copyBib)?.textContent || '';
      flashCopy(btn, txt, 'Copy BibTeX');
    });
  });
  bibHost.querySelector('#bib-copy-group')?.addEventListener('click', (e) => {
    flashCopy(e.currentTarget, visibleEntries.map((x) => x.bibtex).join('\n\n'), `Copy Tab (${visibleEntries.length})`);
  });
  bibHost.querySelector('#bib-copy-all')?.addEventListener('click', (e) => {
    flashCopy(e.currentTarget, BIB_GROUPS.flatMap((g) => g.entries).map((x) => x.bibtex).join('\n\n'), `Copy All ${totalCount}`);
  });
}

function renderCiteModal() {
  const host = document.getElementById('pp-cite-modal-body');
  if (!host) return;
  const allBib = BIB_GROUPS.flatMap((g) => g.entries).map((x) => x.bibtex).join('\n\n');
  const rosetta = BIB_GROUPS[0].entries[0];
  const prh = BIB_GROUPS[0].entries[3];

  host.innerHTML = `
    <div class="q-chip-strip" style="margin-top:0">
      <span class="q-chip is-guard">Native <code>unpaired_rosetta</code> (fdfad84) · <code>platonic-rep</code> CKNNA · 19 Verified BibTeX</span>
    </div>
    <div style="display:flex;flex-wrap:wrap;gap:0.45rem;margin-bottom:0.75rem">
      <button type="button" class="rs-btn is-primary" id="modal-copy-all">Copy All 19 BibTeX</button>
      <a class="rs-btn" href="https://github.com/carteruh/sight-sound-text" target="_blank" rel="noopener">GitHub · Access Required</a>
      <a class="rs-btn" href="https://github.com/dominik-schnaus/unpaired-rosetta/tree/fdfad84" target="_blank" rel="noopener">Upstream Rosetta (fdfad84)</a>
    </div>
    <pre class="bib-pre" style="max-height:290px;overflow:auto">${esc(`${rosetta.bibtex}\n\n${prh.bibtex}`)}</pre>
    <p style="margin:0.6rem 0 0;font-size:12.5px;color:var(--muted)"><a href="#bibtex" id="modal-jump-bib">Browse all 19 categorized entries below ↓</a></p>
  `;

  host.querySelector('#modal-copy-all')?.addEventListener('click', (e) => {
    flashCopy(e.currentTarget, allBib, 'Copy All 19 BibTeX');
  });
  host.querySelector('#modal-jump-bib')?.addEventListener('click', () => {
    const dlg = document.getElementById('pp-cite-dialog');
    if (typeof dlg?.close === 'function') dlg.close();
  });
}

export function renderArchiveAndMethods(ctx) {
  const mHost = document.getElementById('methods');
  if (mHost) {
    const cohorts = ctx.datasets || [];
    const totalClips = cohorts.reduce((s, d) => s + (d.cohort?.train ?? d.train ?? 0) + (d.cohort?.test ?? d.test ?? 0), 0);
    const totalHeld = cohorts.reduce((s, d) => s + (d.cohort?.test ?? d.test ?? 0), 0);
    mHost.innerHTML = `
      <div class="fig-card">
        <div class="fig-head">
          <div class="fig-title-wrap">
            <span class="fig-num">Methods &amp; Pinned Source Code</span>
            <h3 class="fig-title">Protocol specification, statistical guardrails, and exact repository references</h3>
          </div>
          <span class="badge badge-paired">Updated ${esc(fmtWhen(ctx.index?.updated_utc))}</span>
        </div>
        <div class="methods-grid">
          <div>
            <h3>Evaluation &amp; Split Discipline</h3>
            <ul class="methods-list">
              <li><b>Recording-disjoint splits:</b> Every held-out clip (${totalHeld}/${totalClips}) comes from source videos never seen during map fitting.</li>
              <li><b>Native alignment code:</b> All GeoWarP fits run unmodified <code>unpaired_rosetta</code> (upstream <a href="https://github.com/dominik-schnaus/unpaired-rosetta/tree/fdfad84" target="_blank" rel="noopener"><code>dominik-schnaus/unpaired-rosetta @ fdfad84</code></a>; 215/215 files verified intact).</li>
              <li><b>Exact tie handling:</b> Identical text labels produce tied retrieval scores; exact-partner R@1 splits ties evenly (<code>1 / tie_count</code>) and within-space neighbor ties use deterministic encoder-name seeds.</li>
              <li><b>Uncertainty honesty:</b> Single-seed fits are explicitly labeled <code>Single fit (seed 734796314)</code>; 5-seed anchor curves report <code>Mean of 5 seeds (min–max whiskers)</code>.</li>
            </ul>
          </div>
          <div>
            <h3>Pinned Source Code &amp; Provenance</h3>
            <ul class="methods-list">
              <li><b>Study repository:</b> <a href="https://github.com/carteruh/sight-sound-text" target="_blank" rel="noopener"><code>carteruh/sight-sound-text</code></a> <span class="badge">Private repo · access required</span></li>
              <li><b>Backend modules:</b> <code>experiments/contact_prh/</code> (<code>alignment.py</code>, <code>controls.py</code>, <code>similarity_matrices.py</code>, <code>projections.py</code>, <code>raw_table.py</code>, <code>neighbor_graphs.py</code>, <code>tier1_report.py</code>, <code>publish.py</code>, <code>serve.py</code>).</li>
              <li><b>Frontend modules:</b> <code>web/paper/</code> (zero-build ES modules synced byte-for-byte into <code>site/paper/</code>; zero external CDNs).</li>
              <li><b>Provenance bindings:</b> <code>provenance/contact-prh/cohort-bindings.json</code>, <code>tier1-bindings.json</code>, and JSON-only replay archive <code>tier1-results.tar.gz</code>.</li>
            </ul>
          </div>
        </div>
      </div>
    `;
  }

  renderBibSection();
  renderCiteModal();

  const dlHost = document.getElementById('downloads');
  if (dlHost) {
    dlHost.innerHTML = `
      <div class="dl-strip">
        <div>
          <h3>Verified Live JSON Data</h3>
          <ul>
            <li><a href="../prh/index.json">index.json</a> · <a href="../prh/tier1-encoders.json">tier1-encoders.json</a> · <a href="../prh/identifiability.json">identifiability.json</a> · <a href="../prh/environment-audit.json">environment-audit.json</a> · <a href="../prh/scale-gradient.json">scale-gradient.json</a> · <a href="../prh/literature-scale.json">literature-scale.json</a></li>
            <li><a href="../prh/anchor-sensitivity.json">anchor-sensitivity.json (1,500 fits)</a></li>
            <li><a href="../prh/similarity-matrices.json">similarity-matrices.json (N×N)</a></li>
            <li><a href="../prh/raw-events-table.json">raw-events-table.json (236 clips)</a></li>
            <li><a href="../prh/neighbor-graphs.json">neighbor-graphs.json</a> · <a href="../prh/projections.json">projections.json</a></li>
            <li><a href="../prh/platos-key-diagnostics.json">platos-key-diagnostics.json</a> · <a href="../prh/geometry-retrieval.json">geometry-retrieval.json</a></li>
          </ul>
        </div>
        <div>
          <h3>Static Snapshot Figures (PDF)</h3>
          <ul>
            <li><a href="./figures/geometry.pdf">geometry.pdf</a></li>
            <li><a href="./figures/retrieval.pdf">retrieval.pdf</a></li>
            <li><a href="./figures/anchors.pdf">anchors.pdf</a></li>
            <li><a href="./figures/geometry-vs-retrieval.pdf">geometry-vs-retrieval.pdf</a></li>
          </ul>
        </div>
        <div>
          <h3>Static Snapshot Figures (SVG &amp; CSV)</h3>
          <ul>
            <li><a href="./figures/geometry.svg">geometry.svg</a> · <a href="./figures/retrieval.svg">retrieval.svg</a></li>
            <li><a href="./figures/anchors.svg">anchors.svg</a> · <a href="./figures/geometry-vs-retrieval.svg">geometry-vs-retrieval.svg</a></li>
            <li><a href="./figures/data.csv">data.csv (tidy metrics)</a> · <a href="./figures/manifest.json">manifest.json</a></li>
          </ul>
        </div>
      </div>
    `;
  }
}
