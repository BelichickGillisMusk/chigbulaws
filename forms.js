/* ═══════════════════════════════════════════════════════════════
   CHIGBU LAW — FORMS ENGINE v2.0
   Multi-step intake forms, Spanish toggle, file upload
   ═══════════════════════════════════════════════════════════════ */

(function () {
  'use strict';

  /* ── Multi-Step Form Engine ───────────────────────────────────── */
  function initForms() {
    const formContainers = document.querySelectorAll('.intake-form[data-steps]');
    formContainers.forEach(function (container) {
      try {
        const steps = JSON.parse(container.getAttribute('data-steps'));
        const formId = container.getAttribute('data-form-id') || 'Intake';
        const formspreeId = container.getAttribute('data-formspree') || '';
        // Only accept a plain email address from data-email, and encode it,
        // so page text can never turn into a script or a different URL.
        const rawEmail = (container.getAttribute('data-email') || '').trim();
        const formsubmitEmail = encodeURIComponent(
          /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(rawEmail) ? rawEmail : 'chigbulaw@sbcglobal.net'
        ).replace(/%40/g, '@');
        let currentStep = 0;
        let lang = 'en';
        const formData = {};
        const uploadedFiles = {};
        // Optional per-form text, so a short form (e.g. a phone consultation
        // request on a landing page) can say what happens next.
        const customSubmit = { en: container.getAttribute('data-submit-en'), es: container.getAttribute('data-submit-es') };
        const customSuccess = { en: container.getAttribute('data-success-en'), es: container.getAttribute('data-success-es') };
        // A field may carry "default" (e.g. a landing page preselects its topic).
        steps.forEach(function (st) {
          st.fields.forEach(function (f) {
            if (f.default !== undefined && formData[f.name] === undefined) formData[f.name] = f.default;
          });
        });
        const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

        function t(obj) {
          if (typeof obj === 'string') return obj;
          return (obj && obj[lang]) || (obj && obj['en']) || '';
        }

        function render() {
          container.innerHTML = '';

          // Language toggle bar
          const langBar = document.createElement('div');
          langBar.className = 'form-lang-bar';
          const langBtn = document.createElement('button');
          langBtn.type = 'button';
          langBtn.className = 'lang-toggle-btn';
          langBtn.textContent = lang === 'en' ? '🇲🇽 Ver en Español' : '🇺🇸 View in English';
          langBtn.onclick = function () {
            lang = lang === 'en' ? 'es' : 'en';
            render();
          };
          langBar.appendChild(langBtn);
          container.appendChild(langBar);

          // Progress bar
          const progress = document.createElement('div');
          progress.className = 'form-progress';
          const bar = document.createElement('div');
          bar.className = 'form-progress-bar';
          bar.style.width = ((currentStep + 1) / steps.length * 100) + '%';
          progress.appendChild(bar);
          container.appendChild(progress);

          // Step label
          const stepLabel = document.createElement('div');
          stepLabel.className = 'form-step-label';
          const stepTitle = t(steps[currentStep].title);
          stepLabel.innerHTML = '<strong>Step ' + (currentStep + 1) + ' of ' + steps.length + ':</strong> ' + stepTitle;
          container.appendChild(stepLabel);

          // Fields
          const fieldsDiv = document.createElement('div');
          fieldsDiv.className = 'form-fields';
          const step = steps[currentStep];

          step.fields.forEach(function (field) {
            const group = document.createElement('div');
            group.className = 'form-group';

            if (field.type === 'radio' || field.type === 'checkbox') {
              const groupLabel = document.createElement('div');
              groupLabel.className = 'group-label';
              groupLabel.innerHTML = t(field.label) + (field.required ? '<span class="req">*</span>' : '');
              group.appendChild(groupLabel);

              const optGroup = document.createElement('div');
              optGroup.className = field.type === 'radio' ? 'radio-group' : 'checkbox-group';

              const opts = t(field.options);
              opts.forEach(function (opt, i) {
                const label = document.createElement('label');
                label.className = field.type === 'radio' ? 'radio-option' : 'checkbox-option';
                const input = document.createElement('input');
                input.type = field.type;
                input.name = field.name;
                input.value = opt;
                if (field.type === 'radio') {
                  if (formData[field.name] === opt) input.checked = true;
                  input.onchange = function () { formData[field.name] = opt; };
                } else {
                  const saved = formData[field.name] || [];
                  if (saved.includes(opt)) input.checked = true;
                  input.onchange = function () {
                    const arr = formData[field.name] || [];
                    if (this.checked) {
                      formData[field.name] = arr.concat([opt]);
                    } else {
                      formData[field.name] = arr.filter(function (v) { return v !== opt; });
                    }
                  };
                }
                label.appendChild(input);
                label.appendChild(document.createTextNode(opt));
                optGroup.appendChild(label);
              });
              group.appendChild(optGroup);

            } else if (field.type === 'file') {
              const lbl = document.createElement('label');
              lbl.className = 'group-label';
              lbl.textContent = t(field.label);
              group.appendChild(lbl);

              const dropZone = document.createElement('div');
              dropZone.className = 'file-drop-zone';
              dropZone.innerHTML = '<svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg><p>' + (lang === 'en' ? 'Click to upload or drag & drop' : 'Haga clic para subir o arrastre') + '</p><small>' + (lang === 'en' ? 'PDF, JPG, PNG, Word — up to 10 MB total' : 'PDF, JPG, PNG, Word — hasta 10 MB en total') + '</small>';

              const fileInput = document.createElement('input');
              fileInput.type = 'file';
              fileInput.multiple = true;
              fileInput.accept = '.pdf,.jpg,.jpeg,.png,.doc,.docx';
              fileInput.style.display = 'none';

              const fileNames = document.createElement('div');
              fileNames.className = 'file-names';

              function showFileTags() {
                fileNames.innerHTML = '';
                (uploadedFiles[field.name] || []).forEach(function (f) {
                  const tag = document.createElement('span');
                  tag.className = 'file-tag';
                  tag.textContent = f.name;
                  fileNames.appendChild(tag);
                });
              }
              showFileTags();

              // Keep the real File objects (not just names) so they survive
              // Back/Continue and the language toggle, and are sent on submit.
              fileInput.onchange = function () {
                const picked = Array.from(this.files || []);
                const total = picked.reduce(function (sum, f) { return sum + f.size; }, 0);
                if (total > MAX_UPLOAD_BYTES) {
                  showError(lang === 'en'
                    ? 'Files are too large. Please keep uploads under 10 MB total, or bring them to your consultation.'
                    : 'Los archivos son demasiado grandes. Mantenga el total por debajo de 10 MB, o tráigalos a su consulta.');
                  this.value = '';
                  return;
                }
                uploadedFiles[field.name] = picked;
                showFileTags();
              };

              dropZone.onclick = function () { fileInput.click(); };
              dropZone.ondragover = function (e) { e.preventDefault(); dropZone.style.borderColor = 'var(--navy)'; };
              dropZone.ondragleave = function () { dropZone.style.borderColor = ''; };
              dropZone.ondrop = function (e) {
                e.preventDefault();
                dropZone.style.borderColor = '';
                fileInput.files = e.dataTransfer.files;
                fileInput.onchange.call(fileInput);
              };

              group.appendChild(dropZone);
              group.appendChild(fileInput);
              group.appendChild(fileNames);

            } else if (field.type === 'select') {
              const lbl = document.createElement('label');
              lbl.className = 'group-label';
              lbl.innerHTML = t(field.label) + (field.required ? '<span class="req">*</span>' : '');
              group.appendChild(lbl);

              const sel = document.createElement('select');
              sel.name = field.name;
              const blank = document.createElement('option');
              blank.value = '';
              blank.textContent = lang === 'en' ? '— Select an option —' : '— Seleccione una opción —';
              sel.appendChild(blank);

              const opts = t(field.options);
              // Keep a choice (or a page's default) selected when the visitor
              // switches language: match it by position in either language.
              let selIdx = opts.indexOf(formData[field.name]);
              if (selIdx < 0 && field.options && !Array.isArray(field.options) && typeof field.options === 'object') {
                Object.keys(field.options).forEach(function (k) {
                  const i = (field.options[k] || []).indexOf(formData[field.name]);
                  if (selIdx < 0 && i >= 0) selIdx = i;
                });
              }
              if (selIdx >= 0 && selIdx < opts.length) formData[field.name] = opts[selIdx];
              opts.forEach(function (opt, i) {
                const o = document.createElement('option');
                o.value = opt;
                o.textContent = opt;
                if (i === selIdx) o.selected = true;
                sel.appendChild(o);
              });
              sel.onchange = function () { formData[field.name] = this.value; };
              group.appendChild(sel);

            } else if (field.type === 'textarea') {
              const lbl = document.createElement('label');
              lbl.className = 'group-label';
              lbl.innerHTML = t(field.label) + (field.required ? '<span class="req">*</span>' : '');
              group.appendChild(lbl);

              const ta = document.createElement('textarea');
              ta.name = field.name;
              ta.placeholder = t(field.placeholder) || '';
              ta.value = formData[field.name] || '';
              ta.onchange = function () { formData[field.name] = this.value; };
              ta.oninput = function () { formData[field.name] = this.value; };
              group.appendChild(ta);

            } else {
              // text, tel, email
              const lbl = document.createElement('label');
              lbl.className = 'group-label';
              lbl.innerHTML = t(field.label) + (field.required ? '<span class="req">*</span>' : '');
              group.appendChild(lbl);

              const inp = document.createElement('input');
              inp.type = field.type;
              inp.name = field.name;
              inp.placeholder = t(field.placeholder) || '';
              inp.value = formData[field.name] || '';
              inp.onchange = function () { formData[field.name] = this.value; };
              inp.oninput = function () { formData[field.name] = this.value; };
              group.appendChild(inp);
            }

            fieldsDiv.appendChild(group);
          });

          container.appendChild(fieldsDiv);

          // Navigation
          const nav = document.createElement('div');
          nav.className = 'form-nav';

          if (currentStep > 0) {
            const backBtn = document.createElement('button');
            backBtn.type = 'button';
            backBtn.className = 'btn-form-back';
            backBtn.textContent = lang === 'en' ? '← Back' : '← Atrás';
            backBtn.onclick = function () { currentStep--; render(); };
            nav.appendChild(backBtn);
          }

          if (currentStep < steps.length - 1) {
            const nextBtn = document.createElement('button');
            nextBtn.type = 'button';
            nextBtn.className = 'btn-primary btn-form-next';
            nextBtn.textContent = lang === 'en' ? 'Continue →' : 'Continuar →';
            nextBtn.onclick = function () {
              if (validateStep()) { currentStep++; render(); window.scrollTo({ top: container.getBoundingClientRect().top + window.scrollY - 100, behavior: 'smooth' }); }
            };
            nav.appendChild(nextBtn);
          } else {
            const submitBtn = document.createElement('button');
            submitBtn.type = 'button';
            submitBtn.className = 'btn-primary btn-form-submit';
            // Free consultations are only for personal injury and auto accident matters
            const isFreeConsult = /personal injury|auto accident/i.test(formId);
            if (customSubmit[lang] || customSubmit.en) {
              submitBtn.textContent = customSubmit[lang] || customSubmit.en;
            } else if (isFreeConsult) {
              submitBtn.textContent = lang === 'en' ? 'Submit Free Consultation Request' : 'Enviar Solicitud de Consulta Gratuita';
            } else {
              submitBtn.textContent = lang === 'en' ? 'Submit Consultation Request' : 'Enviar Solicitud de Consulta';
            }
            submitBtn.onclick = function () {
              if (validateStep()) { submitForm(submitBtn); }
            };
            nav.appendChild(submitBtn);
          }

          container.appendChild(nav);
        }

        function validateStep() {
          const step = steps[currentStep];
          let valid = true;
          step.fields.forEach(function (field) {
            if (!field.required) return;
            const val = formData[field.name];
            if (!val || (Array.isArray(val) && val.length === 0) || (typeof val === 'string' && val.trim() === '')) {
              valid = false;
              // Highlight the field
              const inputs = container.querySelectorAll('[name="' + field.name + '"]');
              inputs.forEach(function (inp) { inp.classList.add('invalid'); setTimeout(function () { inp.classList.remove('invalid'); }, 3000); });
            }
          });
          if (!valid) {
            const msg = lang === 'en' ? 'Please fill in all required fields.' : 'Por favor complete todos los campos requeridos.';
            showError(msg);
          }
          return valid;
        }

        function showError(msg) {
          let err = container.querySelector('.form-error-msg');
          if (!err) {
            err = document.createElement('div');
            err.className = 'form-error-msg';
            err.style.cssText = 'color:#c0392b; font-size:13px; font-weight:600; margin-top:8px; padding:10px 14px; background:rgba(192,57,43,.06); border:1px solid rgba(192,57,43,.2); border-radius:6px;';
            container.appendChild(err);
          }
          err.textContent = msg;
          setTimeout(function () { if (err.parentNode) err.parentNode.removeChild(err); }, 4000);
        }

        function submitForm(btn) {
          btn.disabled = true;
          btn.textContent = lang === 'en' ? 'Sending…' : 'Enviando…';

          // Build submission payload
          const payload = Object.assign({}, formData, {
            _subject: formId + ' — ' + (formData['name'] || 'New Submission'),
            form_language: lang,
            form_type: formId
          });

          const files = [];
          Object.keys(uploadedFiles).forEach(function (k) {
            (uploadedFiles[k] || []).forEach(function (f) { files.push(f); });
          });

          if (files.length) {
            submitWithFiles(payload, files, btn);
          } else {
            submitAjax(payload);
          }
        }

        // No attachments: FormSubmit's AJAX endpoint returns JSON, so we can
        // show the thank-you message in place. (The plain endpoint redirects
        // to an HTML page, which fetch() cannot read, so it was unreliable.)
        function submitAjax(payload) {
          const endpoint = 'https://formsubmit.co/ajax/' + formsubmitEmail;
          const body = {};
          Object.entries(payload).forEach(function (kv) {
            body[kv[0]] = Array.isArray(kv[1]) ? kv[1].join(', ') : (kv[1] || '');
          });
          body._captcha = 'false';
          body._template = 'table';

          fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
            body: JSON.stringify(body)
          }).then(function (r) {
            return r.json().catch(function () { return {}; }).then(function (j) {
              const ok = r.ok && (j.success === true || j.success === 'true');
              if (ok) { showSuccess(); } else { showFallback(); }
            });
          }).catch(function () { showFallback(); });
        }

        // With attachments: FormSubmit only takes files from a normal
        // multipart form post, so build a real <form>, put the files in it,
        // and submit it. FormSubmit then sends the visitor to /thank-you.html.
        function submitWithFiles(payload, files, btn) {
          const form = document.createElement('form');
          form.method = 'POST';
          form.action = 'https://formsubmit.co/' + formsubmitEmail;
          form.enctype = 'multipart/form-data';
          form.style.display = 'none';

          function hidden(name, value) {
            const i = document.createElement('input');
            i.type = 'hidden';
            i.name = name;
            i.value = value;
            form.appendChild(i);
          }
          Object.entries(payload).forEach(function (kv) {
            hidden(kv[0], Array.isArray(kv[1]) ? kv[1].join(', ') : (kv[1] || ''));
          });
          hidden('_captcha', 'false');
          hidden('_template', 'table');
          hidden('_next', window.location.origin + '/thank-you.html' + (lang === 'es' ? '?lang=es' : ''));

          let attached = false;
          try {
            files.forEach(function (f, i) {
              const dt = new DataTransfer();
              dt.items.add(f);
              const fi = document.createElement('input');
              fi.type = 'file';
              fi.name = i === 0 ? 'attachment' : 'attachment_' + (i + 1);
              fi.files = dt.files;
              form.appendChild(fi);
            });
            attached = true;
          } catch (e) {
            attached = false;
          }

          if (!attached) {
            // This browser can't send the files. Don't send without them or
            // claim they arrived: stop, and tell the visitor what to do.
            // Drop the files so Try Again sends only the answers, as the message says.
            Object.keys(uploadedFiles).forEach(function (k) { uploadedFiles[k] = []; });
            if (btn) {
              btn.disabled = false;
              btn.textContent = lang === 'en' ? 'Try Again' : 'Intentar de Nuevo';
            }
            let err = container.querySelector('.form-error-msg');
            if (!err) {
              err = document.createElement('div');
              err.className = 'form-error-msg';
              err.style.cssText = 'color:#c0392b; font-size:13px; font-weight:600; margin-top:8px; padding:10px 14px; background:rgba(192,57,43,.06); border:1px solid rgba(192,57,43,.2); border-radius:6px;';
              container.appendChild(err);
            }
            err.textContent = lang === 'en'
              ? 'Your browser could not attach your files, so nothing was sent yet. Press Try Again to send your answers without the files, and bring the documents to your consultation. Or call 916-230-6381.'
              : 'Su navegador no pudo adjuntar los archivos, así que todavía no se envió nada. Presione Intentar de Nuevo para enviar sus respuestas sin los archivos, y traiga los documentos a su consulta. O llame al 916-230-6381.';
            return;
          }

          document.body.appendChild(form);
          form.submit();
        }

        function showSuccess() {
          const custom = customSuccess[lang] || customSuccess.en;
          if (custom) {
            // Built with textContent so page text is never treated as HTML.
            container.innerHTML = '';
            const box = document.createElement('div');
            box.className = 'form-success';
            const icon = document.createElement('div');
            icon.className = 'success-icon';
            icon.textContent = '✓';
            const h = document.createElement('h3');
            h.textContent = lang === 'en' ? 'Request Received!' : '¡Solicitud Recibida!';
            const para = document.createElement('p');
            para.textContent = custom + ' ';
            const tel = document.createElement('a');
            tel.href = 'tel:9162306381';
            tel.textContent = '916-230-6381';
            para.appendChild(document.createTextNode(lang === 'en' ? 'For anything urgent, call ' : 'Para algo urgente, llame al '));
            para.appendChild(tel);
            para.appendChild(document.createTextNode('.'));
            box.appendChild(icon); box.appendChild(h); box.appendChild(para);
            container.appendChild(box);
            return;
          }
          container.innerHTML = '<div class="form-success">' +
            '<div class="success-icon">✓</div>' +
            '<h3>' + (lang === 'en' ? 'Request Received!' : '¡Solicitud Recibida!') + '</h3>' +
            '<p>' + (lang === 'en'
              ? 'Thank you. Clifford\'s office will contact you within 1 business day. For urgent matters, call <a href="tel:9162306381">916-230-6381</a> directly.'
              : 'Gracias. La oficina de Clifford se comunicará con usted dentro de 1 día hábil. Para asuntos urgentes, llame directamente al <a href="tel:9162306381">916-230-6381</a>.') +
            '</p></div>';
        }

        function showFallback() {
          // Never claim it was received when it was not.
          container.innerHTML = '<div class="form-success">' +
            '<h3>' + (lang === 'en' ? 'Not sent' : 'No se envió') + '</h3>' +
            '<p>' + (lang === 'en'
              ? 'We could not send your message. Please call <a href="tel:9162306381">916-230-6381</a> or email <a href="mailto:chigbulaw@sbcglobal.net">chigbulaw@sbcglobal.net</a>.'
              : 'No pudimos enviar su mensaje. Llame al <a href="tel:9162306381">916-230-6381</a> o escriba a <a href="mailto:chigbulaw@sbcglobal.net">chigbulaw@sbcglobal.net</a>.') +
            '</p></div>';
        }

        // Init
        render();

      } catch (e) {
        console.warn('Form init error:', e);
      }
    });
  }

  /* ── Nav Social Icon Style ────────────────────────────────────── */
  function styleNavSocial() {
    const style = document.createElement('style');
    style.textContent = '.nav-social { display:inline-flex; align-items:center; padding:6px 8px !important; opacity:.7; transition:opacity .2s; } .nav-social:hover { opacity:1; }';
    document.head.appendChild(style);
  }

  /* ── Init ─────────────────────────────────────────────────────── */
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      initForms();
      styleNavSocial();
    });
  } else {
    initForms();
    styleNavSocial();
  }

})();
