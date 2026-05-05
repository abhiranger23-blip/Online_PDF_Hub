document.addEventListener('DOMContentLoaded', () => {
    // UI Elements
    const editor = document.getElementById('editor');
    const toolBtns = document.querySelectorAll('.tool-btn');
    const formatBlock = document.getElementById('formatBlock');
    const foreColor = document.getElementById('foreColor');
    const clearBtn = document.getElementById('clearBtn');
    const downloadPdfBtn = document.getElementById('downloadPdfBtn');
    const insertImageBtn = document.getElementById('insertImageBtn');
    const imageInput = document.getElementById('imageInput');
    
    // Create loading overlay
    const loadingOverlay = document.createElement('div');
    loadingOverlay.className = 'loading-overlay';
    loadingOverlay.innerHTML = `
        <div class="spinner"></div>
        <h2>Generating PDF...</h2>
        <p>Please wait while we prepare your document</p>
    `;
    document.body.appendChild(loadingOverlay);

    // Initial focus on editor
    editor.focus();

    // Toolbar logic
    toolBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            const command = btn.getAttribute('data-command');
            document.execCommand(command, false, null);
            editor.focus();
            updateToolbarState();
        });
    });

    formatBlock.addEventListener('change', (e) => {
        document.execCommand('formatBlock', false, e.target.value);
        editor.focus();
    });

    foreColor.addEventListener('input', (e) => {
        document.execCommand('foreColor', false, e.target.value);
        editor.focus();
    });

    insertImageBtn.addEventListener('click', (e) => {
        e.preventDefault();
        imageInput.click();
    });

    imageInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (readerEvent) => {
                document.execCommand('insertImage', false, readerEvent.target.result);
                editor.focus();
                imageInput.value = ''; // Reset input
            };
            reader.readAsDataURL(file);
        }
    });

    // Update active state of toolbar buttons based on cursor position
    const updateToolbarState = () => {
        toolBtns.forEach(btn => {
            const command = btn.getAttribute('data-command');
            if (document.queryCommandState(command)) {
                btn.classList.add('active');
            } else {
                btn.classList.remove('active');
            }
        });
    };

    // Listen to selection changes to update toolbar
    document.addEventListener('selectionchange', updateToolbarState);
    editor.addEventListener('keyup', updateToolbarState);
    editor.addEventListener('mouseup', updateToolbarState);

    // Clear document
    clearBtn.addEventListener('click', () => {
        if (confirm('Are you sure you want to clear the document?')) {
            editor.innerHTML = '<p><br></p>';
            editor.focus();
        }
    });

    // Download PDF logic
    downloadPdfBtn.addEventListener('click', async () => {
        loadingOverlay.classList.add('active');
        
        // Element to convert
        const element = document.getElementById('document-content');
        
        // Setup html2pdf options
        const opt = {
            margin:       0,
            filename:     'document.pdf',
            image:        { type: 'jpeg', quality: 0.98 },
            html2canvas:  { scale: 2, useCORS: true, logging: false },
            jsPDF:        { unit: 'mm', format: 'a4', orientation: 'portrait' }
        };

        try {
            // Give UI time to show loader
            await new Promise(resolve => setTimeout(resolve, 100));
            
            // Generate and save PDF
            await html2pdf().set(opt).from(element).save();
        } catch (error) {
            console.error('Error generating PDF:', error);
            alert('An error occurred while generating the PDF.');
        } finally {
            loadingOverlay.classList.remove('active');
        }
    });

    // --- Tab Switching Logic ---
    const tabBtns = document.querySelectorAll('.tab-btn');
    const tabPanes = document.querySelectorAll('.tab-pane');
    const createActions = document.getElementById('createActions');
    const mergeActions = document.getElementById('mergeActions');

    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            // Update active button
            tabBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            // Update active pane
            const targetTab = btn.getAttribute('data-tab');
            tabPanes.forEach(pane => {
                pane.classList.remove('active');
                if (pane.id === `tab-${targetTab}`) {
                    pane.classList.add('active');
                }
            });

            // Toggle header actions
            if (targetTab === 'create') {
                createActions.style.display = 'flex';
                mergeActions.style.display = 'none';
                document.getElementById('word2pdfActions').style.display = 'none';
                document.getElementById('pdf2wordActions').style.display = 'none';
                document.getElementById('imageresizerActions').style.display = 'none';
            } else if (targetTab === 'merge') {
                createActions.style.display = 'none';
                mergeActions.style.display = 'flex';
                document.getElementById('word2pdfActions').style.display = 'none';
                document.getElementById('pdf2wordActions').style.display = 'none';
                document.getElementById('imageresizerActions').style.display = 'none';
            } else if (targetTab === 'word2pdf') {
                createActions.style.display = 'none';
                mergeActions.style.display = 'none';
                document.getElementById('word2pdfActions').style.display = 'flex';
                document.getElementById('pdf2wordActions').style.display = 'none';
                document.getElementById('imageresizerActions').style.display = 'none';
            } else if (targetTab === 'pdf2word') {
                createActions.style.display = 'none';
                mergeActions.style.display = 'none';
                document.getElementById('word2pdfActions').style.display = 'none';
                document.getElementById('pdf2wordActions').style.display = 'flex';
                document.getElementById('imageresizerActions').style.display = 'none';
            } else if (targetTab === 'imageresizer') {
                createActions.style.display = 'none';
                mergeActions.style.display = 'none';
                document.getElementById('word2pdfActions').style.display = 'none';
                document.getElementById('pdf2wordActions').style.display = 'none';
                document.getElementById('imageresizerActions').style.display = 'flex';
            }
        });
    });

    // --- Merge PDF Logic ---
    const pdfFileInput = document.getElementById('pdfFileInput');
    const uploadZone = document.getElementById('uploadZone');
    const fileList = document.getElementById('fileList');
    const fileCount = document.getElementById('fileCount');
    const executeMergeBtn = document.getElementById('executeMergeBtn');
    const clearMergeBtn = document.getElementById('clearMergeBtn');
    
    let selectedFiles = [];

    const updateFileListUI = () => {
        fileList.innerHTML = '';
        fileCount.textContent = selectedFiles.length;
        
        if (selectedFiles.length > 0) {
            executeMergeBtn.disabled = false;
        } else {
            executeMergeBtn.disabled = true;
        }

        selectedFiles.forEach((file, index) => {
            const li = document.createElement('li');
            li.className = 'file-item';
            
            const sizeKB = (file.size / 1024).toFixed(1);
            
            li.innerHTML = `
                <div class="file-info">
                    <i class="fa-solid fa-file-pdf"></i>
                    <div>
                        <div class="file-name" title="${file.name}">${file.name}</div>
                        <div class="file-size">${sizeKB} KB</div>
                    </div>
                </div>
                <button class="remove-file-btn" data-index="${index}" title="Remove file">
                    <i class="fa-solid fa-xmark"></i>
                </button>
            `;
            
            fileList.appendChild(li);
        });

        // Add event listeners to remove buttons
        document.querySelectorAll('.remove-file-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const index = parseInt(btn.currentTarget.getAttribute('data-index'));
                selectedFiles.splice(index, 1);
                updateFileListUI();
            });
        });
    };

    const handleFiles = (files) => {
        for (let i = 0; i < files.length; i++) {
            if (files[i].type === 'application/pdf') {
                selectedFiles.push(files[i]);
            } else {
                alert(`File ${files[i].name} is not a PDF.`);
            }
        }
        updateFileListUI();
        // Reset file input so same files can be selected again if removed
        pdfFileInput.value = '';
    };

    pdfFileInput.addEventListener('change', (e) => {
        handleFiles(e.target.files);
    });

    // Drag and Drop support
    uploadZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        uploadZone.classList.add('dragover');
    });

    uploadZone.addEventListener('dragleave', (e) => {
        e.preventDefault();
        uploadZone.classList.remove('dragover');
    });

    uploadZone.addEventListener('drop', (e) => {
        e.preventDefault();
        uploadZone.classList.remove('dragover');
        if (e.dataTransfer.files) {
            handleFiles(e.dataTransfer.files);
        }
    });

    clearMergeBtn.addEventListener('click', () => {
        if (selectedFiles.length > 0 && confirm('Clear all selected files?')) {
            selectedFiles = [];
            updateFileListUI();
        }
    });

    executeMergeBtn.addEventListener('click', async () => {
        if (selectedFiles.length < 2) {
            alert('Please select at least 2 PDF files to merge.');
            return;
        }

        loadingOverlay.querySelector('h2').textContent = 'Merging PDFs...';
        loadingOverlay.classList.add('active');

        try {
            const mergedPdf = await PDFLib.PDFDocument.create();

            for (const file of selectedFiles) {
                const arrayBuffer = await file.arrayBuffer();
                const pdfDoc = await PDFLib.PDFDocument.load(arrayBuffer);
                const copiedPages = await mergedPdf.copyPages(pdfDoc, pdfDoc.getPageIndices());
                copiedPages.forEach((page) => {
                    mergedPdf.addPage(page);
                });
            }

            const mergedPdfFile = await mergedPdf.save();
            
            // Create a Blob and trigger download
            const blob = new Blob([mergedPdfFile], { type: 'application/pdf' });
            const url = URL.createObjectURL(blob);
            
            const a = document.createElement('a');
            a.href = url;
            a.download = 'merged-document.pdf';
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            
        } catch (error) {
            console.error('Error merging PDFs:', error);
            alert('An error occurred while merging the PDFs.');
        } finally {
            loadingOverlay.querySelector('h2').textContent = 'Generating PDF...'; // Reset text
            loadingOverlay.classList.remove('active');
        }
    });

    // --- Word to PDF Logic ---
    const wordFileInput = document.getElementById('wordFileInput');
    const wordUploadZone = document.getElementById('wordUploadZone');
    const wordFileContainer = document.getElementById('wordFileContainer');
    const wordFileItem = document.getElementById('wordFileItem');
    const clearWordBtn = document.getElementById('clearWordBtn');
    const convertWordToPdfBtn = document.getElementById('convertWordToPdfBtn');
    const wordRenderContainer = document.getElementById('wordRenderContainer');

    let currentWordFile = null;

    const handleWordFile = (file) => {
        if (!file.name.endsWith('.docx')) {
            alert('Please select a valid .docx file.');
            return;
        }
        currentWordFile = file;
        const sizeKB = (file.size / 1024).toFixed(1);
        wordFileItem.innerHTML = `
            <div class="file-info">
                <i class="fa-solid fa-file-word" style="color: #2b579a;"></i>
                <div>
                    <div class="file-name" title="${file.name}">${file.name}</div>
                    <div class="file-size">${sizeKB} KB</div>
                </div>
            </div>
        `;
        wordFileContainer.style.display = 'block';
        convertWordToPdfBtn.disabled = false;
        wordFileInput.value = '';
    };

    wordFileInput.addEventListener('change', (e) => {
        if (e.target.files.length > 0) handleWordFile(e.target.files[0]);
    });

    wordUploadZone.addEventListener('dragover', (e) => { e.preventDefault(); wordUploadZone.classList.add('dragover'); });
    wordUploadZone.addEventListener('dragleave', (e) => { e.preventDefault(); wordUploadZone.classList.remove('dragover'); });
    wordUploadZone.addEventListener('drop', (e) => {
        e.preventDefault();
        wordUploadZone.classList.remove('dragover');
        if (e.dataTransfer.files.length > 0) handleWordFile(e.dataTransfer.files[0]);
    });

    clearWordBtn.addEventListener('click', () => {
        currentWordFile = null;
        wordFileContainer.style.display = 'none';
        convertWordToPdfBtn.disabled = true;
    });

    convertWordToPdfBtn.addEventListener('click', async () => {
        if (!currentWordFile) return;
        
        loadingOverlay.querySelector('h2').textContent = 'Converting Word to PDF...';
        loadingOverlay.classList.add('active');

        try {
            const arrayBuffer = await currentWordFile.arrayBuffer();
            const result = await mammoth.convertToHtml({ arrayBuffer: arrayBuffer });
            
            // Render HTML to hidden container
            wordRenderContainer.innerHTML = result.value;
            wordRenderContainer.style.display = 'block'; // Make it visible temporarily for rendering

            // Give the browser a moment to render the HTML
            await new Promise(resolve => setTimeout(resolve, 100));

            const opt = {
                margin:       10,
                filename:     currentWordFile.name.replace('.docx', '.pdf'),
                image:        { type: 'jpeg', quality: 0.98 },
                html2canvas:  { scale: 2, useCORS: true, logging: false },
                jsPDF:        { unit: 'mm', format: 'a4', orientation: 'portrait' }
            };

            await html2pdf().set(opt).from(wordRenderContainer).save();

        } catch (error) {
            console.error('Error converting Word to PDF:', error);
            alert('An error occurred during conversion.');
        } finally {
            wordRenderContainer.style.display = 'none';
            loadingOverlay.classList.remove('active');
        }
    });

    // --- PDF to Word Logic ---
    const pdfToWordInput = document.getElementById('pdfToWordInput');
    const pdfUploadZone = document.getElementById('pdfUploadZone');
    const pdfFileContainer = document.getElementById('pdfFileContainer');
    const pdfFileItem = document.getElementById('pdfFileItem');
    const clearPdfBtn = document.getElementById('clearPdfBtn');
    const convertPdfToWordBtn = document.getElementById('convertPdfToWordBtn');

    let currentPdfToWordFile = null;

    const handlePdfToWordFile = (file) => {
        if (file.type !== 'application/pdf') {
            alert('Please select a valid PDF file.');
            return;
        }
        currentPdfToWordFile = file;
        const sizeKB = (file.size / 1024).toFixed(1);
        pdfFileItem.innerHTML = `
            <div class="file-info">
                <i class="fa-solid fa-file-pdf" style="color: #ef4444;"></i>
                <div>
                    <div class="file-name" title="${file.name}">${file.name}</div>
                    <div class="file-size">${sizeKB} KB</div>
                </div>
            </div>
        `;
        pdfFileContainer.style.display = 'block';
        convertPdfToWordBtn.disabled = false;
        pdfToWordInput.value = '';
    };

    pdfToWordInput.addEventListener('change', (e) => {
        if (e.target.files.length > 0) handlePdfToWordFile(e.target.files[0]);
    });

    pdfUploadZone.addEventListener('dragover', (e) => { e.preventDefault(); pdfUploadZone.classList.add('dragover'); });
    pdfUploadZone.addEventListener('dragleave', (e) => { e.preventDefault(); pdfUploadZone.classList.remove('dragover'); });
    pdfUploadZone.addEventListener('drop', (e) => {
        e.preventDefault();
        pdfUploadZone.classList.remove('dragover');
        if (e.dataTransfer.files.length > 0) handlePdfToWordFile(e.dataTransfer.files[0]);
    });

    clearPdfBtn.addEventListener('click', () => {
        currentPdfToWordFile = null;
        pdfFileContainer.style.display = 'none';
        convertPdfToWordBtn.disabled = true;
    });

    convertPdfToWordBtn.addEventListener('click', async () => {
        if (!currentPdfToWordFile) return;

        loadingOverlay.querySelector('h2').textContent = 'Extracting Text to Word...';
        loadingOverlay.classList.add('active');

        try {
            const arrayBuffer = await currentPdfToWordFile.arrayBuffer();
            const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
            
            let extractedHtml = '<html><head><meta charset="utf-8"></head><body>';

            for (let i = 1; i <= pdf.numPages; i++) {
                const page = await pdf.getPage(i);
                const textContent = await page.getTextContent();
                
                // Very basic reconstruction of text
                let lastY = -1;
                let text = '';
                for (let item of textContent.items) {
                    if (lastY !== item.transform[5] && lastY !== -1) {
                        text += '<br>'; // New line
                    }
                    text += item.str;
                    lastY = item.transform[5];
                }
                extractedHtml += `<p>${text}</p>`;
                if (i < pdf.numPages) extractedHtml += '<br style="page-break-after: always; clear:both" />';
            }

            extractedHtml += '</body></html>';

            // Create .doc file blob
            const blob = new Blob(['\\ufeff', extractedHtml], {
                type: 'application/msword'
            });

            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = currentPdfToWordFile.name.replace('.pdf', '.doc');
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);

        } catch (error) {
            console.error('Error converting PDF to Word:', error);
            alert('An error occurred during extraction.');
        } finally {
            loadingOverlay.classList.remove('active');
        }
    });

    // --- Image Resizer Logic ---
    const imageResizeInput = document.getElementById('imageResizeInput');
    const imageUploadZone = document.getElementById('imageUploadZone');
    const imageResizeSettings = document.getElementById('imageResizeSettings');
    const clearImageBtn = document.getElementById('clearImageBtn');
    const downloadResizedBtn = document.getElementById('downloadResizedBtn');
    const resizeWidth = document.getElementById('resizeWidth');
    const resizeHeight = document.getElementById('resizeHeight');
    const aspectRatioToggle = document.getElementById('aspectRatioToggle');
    const aspectRatioIcon = document.getElementById('aspectRatioIcon');
    const applyResizeBtn = document.getElementById('applyResizeBtn');
    const resizePreview = document.getElementById('resizePreview');
    const previewSizeText = document.getElementById('previewSizeText');

    let currentResizeImage = null;
    let originalImageWidth = 0;
    let originalImageHeight = 0;
    let maintainAspectRatio = true;
    let originalFilename = '';

    aspectRatioToggle.addEventListener('click', () => {
        maintainAspectRatio = !maintainAspectRatio;
        if (maintainAspectRatio) {
            aspectRatioIcon.classList.remove('fa-link-slash');
            aspectRatioIcon.classList.add('fa-link');
            aspectRatioToggle.style.color = 'var(--primary-color)';
            // recalculate height based on width
            if (resizeWidth.value && originalImageWidth) {
                const ratio = originalImageHeight / originalImageWidth;
                resizeHeight.value = Math.round(resizeWidth.value * ratio);
            }
        } else {
            aspectRatioIcon.classList.remove('fa-link');
            aspectRatioIcon.classList.add('fa-link-slash');
            aspectRatioToggle.style.color = 'var(--text-secondary)';
        }
    });

    resizeWidth.addEventListener('input', () => {
        if (maintainAspectRatio && originalImageWidth) {
            const ratio = originalImageHeight / originalImageWidth;
            resizeHeight.value = Math.round(resizeWidth.value * ratio);
        }
    });

    resizeHeight.addEventListener('input', () => {
        if (maintainAspectRatio && originalImageHeight) {
            const ratio = originalImageWidth / originalImageHeight;
            resizeWidth.value = Math.round(resizeHeight.value * ratio);
        }
    });

    const formatBytes = (bytes, decimals = 2) => {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const dm = decimals < 0 ? 0 : decimals;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
    };

    const handleResizeImageFile = (file) => {
        if (!file.type.startsWith('image/')) {
            alert('Please select a valid image file.');
            return;
        }
        
        originalFilename = file.name;
        
        const reader = new FileReader();
        reader.onload = (e) => {
            const img = new Image();
            img.onload = () => {
                currentResizeImage = img;
                originalImageWidth = img.width;
                originalImageHeight = img.height;
                
                resizeWidth.value = img.width;
                resizeHeight.value = img.height;
                
                resizePreview.src = e.target.result;
                previewSizeText.textContent = `${img.width}x${img.height} • ${formatBytes(file.size)}`;
                
                imageResizeSettings.style.display = 'block';
                downloadResizedBtn.disabled = false;
            };
            img.src = e.target.result;
        };
        reader.readAsDataURL(file);
        imageResizeInput.value = '';
    };

    imageResizeInput.addEventListener('change', (e) => {
        if (e.target.files.length > 0) handleResizeImageFile(e.target.files[0]);
    });

    imageUploadZone.addEventListener('dragover', (e) => { e.preventDefault(); imageUploadZone.classList.add('dragover'); });
    imageUploadZone.addEventListener('dragleave', (e) => { e.preventDefault(); imageUploadZone.classList.remove('dragover'); });
    imageUploadZone.addEventListener('drop', (e) => {
        e.preventDefault();
        imageUploadZone.classList.remove('dragover');
        if (e.dataTransfer.files.length > 0) handleResizeImageFile(e.dataTransfer.files[0]);
    });

    clearImageBtn.addEventListener('click', () => {
        currentResizeImage = null;
        imageResizeSettings.style.display = 'none';
        downloadResizedBtn.disabled = true;
        resizePreview.src = '';
    });

    const applyResize = () => {
        if (!currentResizeImage) return;
        
        const width = parseInt(resizeWidth.value);
        const height = parseInt(resizeHeight.value);
        
        if (width <= 0 || height <= 0 || isNaN(width) || isNaN(height)) {
            alert('Please enter valid width and height greater than 0.');
            return;
        }
        
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(currentResizeImage, 0, 0, width, height);
        
        const dataUrl = canvas.toDataURL(currentResizeImage.src.includes('png') ? 'image/png' : 'image/jpeg', 0.9);
        resizePreview.src = dataUrl;
        
        // Estimate size from base64 (approximate)
        const sizeInBytes = Math.round((dataUrl.length - 'data:image/jpeg;base64,'.length) * 3 / 4);
        previewSizeText.textContent = `${width}x${height} • ~${formatBytes(sizeInBytes)}`;
    };

    applyResizeBtn.addEventListener('click', applyResize);

    downloadResizedBtn.addEventListener('click', () => {
        if (!resizePreview.src) return;
        
        const a = document.createElement('a');
        a.href = resizePreview.src;
        // Keep extension but add -resized
        const extMatch = originalFilename.match(/\\.[^/.]+$/);
        const ext = extMatch ? extMatch[0] : '.jpg';
        const nameWithoutExt = originalFilename.replace(ext, '');
        a.download = `${nameWithoutExt}-resized${ext}`;
        
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
    });
});
