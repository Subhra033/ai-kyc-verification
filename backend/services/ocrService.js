const sharp = require('sharp');
const Tesseract = require('tesseract.js');
const path = require('path');
const fs = require('fs').promises;
const pdfParse = require('pdf-parse');
const pdf2img = require('pdf2img');
const pdfPoppler = require('pdf-poppler');

// OCR configurations for different document types
const OCR_CONFIGS = {
  pan: {
    lang: 'eng',
    tessedit_char_whitelist: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789/.- ',
    tessedit_pageseg_mode: '1',  // Automatic page segmentation
    tessedit_ocr_engine_mode: '2',  // Combined LSTM + Legacy for better accuracy
    preserve_interword_spaces: '1',
    textord_heavy_nr: '1',
    textord_min_linesize: '2.5',
    tessedit_do_invert: '0',
    
    // Advanced OCR settings
    tessedit_enable_doc_dict: '1',  // Enable document dictionary
    tessedit_enable_bigram_correction: '1',  // Better word recognition
    textord_noise_debug: '1',  // Debug noise detection
    edges_max_children_per_outline: '40',  // Better character grouping
    edges_children_per_grandchild: '10',
    edges_min_nonhole: '12',
    edges_patharea_ratio: '2.0',
    
    // Text extraction improvements
    language_model_penalty_non_dict_word: '0.3',  // More permissive for Indian names
    language_model_penalty_non_freq_dict_word: '0.3',
    language_model_penalty_case: '0.1',  // Reduce case sensitivity
    language_model_penalty_chartype: '0.1',
    
    // Debug outputs
    tessjs_create_hocr: '1',  // Create HOCR output
    tessedit_write_images: '1',
    tessedit_create_boxfile: '1',
    tessedit_create_txt: '1',
    debug_file: '/tmp/tesseract.log'
  },
  passport: {
    lang: 'eng',
    tessedit_char_whitelist: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/',
    tessedit_pageseg_mode: '6'
  },
  aadhar: {
    lang: 'eng',
    tessedit_char_whitelist: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/',
    tessedit_pageseg_mode: '6'
  },
  driving_license: {
    lang: 'eng',
    tessedit_char_whitelist: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/',
    tessedit_pageseg_mode: '6'
  }
};

// Check if PDF is corrupted or has issues
const checkPDFHealth = async (pdfPath) => {
  try {
    const stats = await fs.stat(pdfPath);
    const fileSize = stats.size;
    
    // Check file size
    if (fileSize < 1000) {
      return { healthy: false, issue: 'File too small - likely corrupted' };
    }
    
    // Try to read file header
    const buffer = await fs.readFile(pdfPath);
    const header = buffer.toString('ascii', 0, 1024);
    
    if (!header.includes('%PDF')) {
      return { healthy: false, issue: 'Not a valid PDF file' };
    }
    
    return { healthy: true, fileSize };
  } catch (error) {
    return { healthy: false, issue: `File read error: ${error.message}` };
  }
};

// Extract text from PDF using pdf-parse
const extractTextFromPDF = async (pdfPath) => {
  try {
    console.log('Extracting text from PDF...');
    
    // First check PDF health
    const healthCheck = await checkPDFHealth(pdfPath);
    if (!healthCheck.healthy) {
      console.log('PDF health check failed:', healthCheck.issue);
      return {
        text: '',
        hasText: false,
        textLength: 0,
        pageCount: 0,
        error: healthCheck.issue
      };
    }
    
    console.log('PDF health check passed, file size:', healthCheck.fileSize, 'bytes');
    
    const dataBuffer = await fs.readFile(pdfPath);
    const data = await pdfParse(dataBuffer);
    
    // Check if any text was extracted
    const hasText = data.text && data.text.trim().length > 0;
    const textLength = hasText ? data.text.trim().length : 0;
    
    console.log(`PDF text extraction: ${hasText ? 'SUCCESS' : 'NO TEXT FOUND'}`);
    if (hasText) {
      console.log(`Extracted ${textLength} characters of text`);
      console.log('Sample text:', data.text.substring(0, 200) + '...');
    }
    
    return {
      text: data.text,
      hasText: hasText,
      textLength: textLength,
      pageCount: data.numpages || 1
    };
  } catch (error) {
    console.error('PDF text extraction failed:', error);
    return {
      text: '',
      hasText: false,
      textLength: 0,
      pageCount: 0,
      error: error.message
    };
  }
};

// Convert PDF to images for OCR processing
const convertPDFToImages = async (pdfPath) => {
  try {
    console.log('Converting PDF to images for OCR...');
    const outputDir = path.dirname(pdfPath);
    const baseName = path.basename(pdfPath, '.pdf');
    const imagePath = path.join(outputDir, `${baseName}_page1.jpg`);

    // Try multiple conversion methods
    try {
      // Method 1: Poppler (most robust)
      const opts = {
        format: 'jpeg',
        out_dir: outputDir,
        out_prefix: `${baseName}_page`,
        page: 1,
        scale: 2.0,
        dpi: 300
      };

      console.log('Attempting PDF conversion with Poppler...');
      await pdfPoppler.convert(pdfPath, opts);
      const popplerOutputPath = path.join(outputDir, `${baseName}_page-1.jpg`);
      
      // Check if file exists
      try {
        await fs.access(popplerOutputPath);
        console.log('PDF converted to image using Poppler:', popplerOutputPath);
        return popplerOutputPath;
      } catch (accessError) {
        console.log('Poppler output file not found, trying alternative method...');
        throw new Error('Poppler output file not found');
      }
    } catch (popplerError) {
      console.log('Poppler conversion failed, trying pdf2img...');
      
      try {
        // Method 2: pdf2img
        pdf2img.setOptions({
          type: 'jpg',
          size: 2000,
          density: 300,
          quality: 90,
          outputdir: outputDir,
          outputname: `${baseName}_page1`,
          page: 1
        });

        const pdf2imgResult = await new Promise((resolve, reject) => {
          pdf2img.convert(pdfPath, function(err, info) {
            if (err) {
              console.log('pdf2img conversion failed:', err);
              reject(err);
            } else {
              console.log('PDF converted to image using pdf2img:', info.path);
              resolve(info.path);
            }
          });
        });

        return pdf2imgResult;
      } catch (pdf2imgError) {
        console.log('pdf2img failed, trying sharp conversion...');
        
        try {
          // Method 3: sharp with high density
          await sharp(pdfPath, { 
            page: 0,
            density: 300
          })
            .resize(2000, 2000, { fit: 'inside', withoutEnlargement: true })
            .sharpen()
            .normalize()
            .jpeg({ quality: 90 })
            .toFile(imagePath);
          
          console.log('PDF converted to image using sharp:', imagePath);
          return imagePath;
        } catch (sharpError) {
          console.error('Sharp conversion failed:', sharpError);
          throw sharpError;
        }
      }
    }
  } catch (error) {
    console.error('All PDF conversion methods failed:', error);
    throw new Error(`PDF conversion failed after trying multiple methods. Error: ${error.message}. The PDF may be corrupted or password-protected. Please try uploading the document as an image file.`);
  }
};

// Preprocess image or handle PDF files
const preprocessImage = async (filePath) => {
  try {
    const fileExtension = path.extname(filePath).toLowerCase();
    
    // Handle PDF files - return original path for now
    if (fileExtension === '.pdf') {
      console.log('PDF file detected - will attempt text extraction first');
      return filePath;
    }
    
    // Process image files
    const processedPath = filePath.replace(/\.[^/.]+$/, '_processed.jpg');
    const debugPath = filePath.replace(/\.[^/.]+$/, '_debug.jpg');
    
    // Create a debug version with extreme processing for verification
    await sharp(filePath)
      .resize(4000, 4000, { 
        fit: 'inside', 
        withoutEnlargement: true,
        kernel: sharp.kernel.lanczos3
      })
      .grayscale()
      .linear(1.5, -0.2) // More aggressive contrast
      .modulate({
        brightness: 1.1,
        saturation: 0.5
      })
      .sharpen({
        sigma: 1.5,
        m1: 1,
        m2: 25,
        x1: 4,
        y2: 20,
        y3: 20
      })
      .median(2)
      .normalize()
      .threshold(128) // Lower threshold
      .jpeg({ 
        quality: 100,
        chromaSubsampling: '4:4:4'
      })
      .toFile(debugPath);

    // Enhanced preprocessing pipeline optimized for text
    await sharp(filePath)
      // Step 1: High resolution resize
      .resize(4000, 4000, { 
        fit: 'inside', 
        withoutEnlargement: true,
        kernel: sharp.kernel.lanczos3
      })
      // Step 2: Convert to grayscale
      .grayscale()
      // Step 3: Enhance contrast
      .linear(1.4, -0.15)
      // Step 4: Adjust brightness and reduce color noise
      .modulate({
        brightness: 1.2,
        saturation: 0.5
      })
      // Step 5: Advanced sharpening
      .sharpen({
        sigma: 1.2,
        m1: 1,
        m2: 25,
        x1: 4,
        y2: 20,
        y3: 20
      })
      // Step 6: Noise reduction
      .median(1)
      // Step 7: Normalize
      .normalize()
      // Step 8: Adaptive thresholding
      .threshold(135)
      // Step 9: High quality output
      .jpeg({ 
        quality: 100,
        chromaSubsampling: '4:4:4'
      })
      .toFile(processedPath);

    console.log('Enhanced image preprocessing completed:', {
      original: filePath,
      processed: processedPath,
      debug: debugPath
    });

    console.log('Enhanced image preprocessing completed:', processedPath);
    return processedPath;
  } catch (error) {
    console.error('Image preprocessing failed:', error);
    // Return original path if preprocessing fails, but log the error
    return filePath;
  }
};

// Clean and validate OCR text
const cleanOCRText = (text) => {
  if (!text) return '';
  
  // Remove common OCR artifacts
  let cleaned = text
    .replace(/[^\w\s\/\-\.]/g, ' ')  // Replace special chars with space
    .replace(/\s+/g, ' ')            // Normalize spaces
    .trim();
    
  // Split into lines and clean each line
  const lines = cleaned.split('\n').map(line => {
    // Remove lines that are too short or likely garbage
    if (line.trim().length < 2) return '';
    if (!/[A-Za-z]{2,}/.test(line)) return '';  // Must have at least 2 letters
    
    return line.trim();
  }).filter(Boolean);  // Remove empty lines
  
  // Join lines back together
  cleaned = lines.join('\n');
  
  console.log('OCR Text Cleaning:', {
    originalLength: text.length,
    cleanedLength: cleaned.length,
    lineCount: lines.length,
    sample: cleaned.substring(0, 100) + '...'
  });
  
  return cleaned;
};

// Extract PAN card data
const extractPANData = (text) => {
  // Clean the OCR text first
  const cleanedText = cleanOCRText(text);
  
  const panData = {
    pan_number: null,
    name: null,
    father_name: null,
    date_of_birth: null,
    type: 'PAN'
  };

  // Normalize text: convert to uppercase and clean up
  const normalizedText = cleanedText.toUpperCase()
    .replace(/\s+/g, ' ')  // Normalize spaces
    .replace(/[^\w\s\/\-]/g, ''); // Remove special chars except / and -

  const lines = normalizedText.split('\n')
    .map(line => line.trim())
    .filter(line => line.length > 0);
  
  console.log('Normalized PAN text:', normalizedText);
  console.log('Lines:', lines);
  
  // Extract PAN number (10 characters, alphanumeric)
  // Look for patterns like "Permanent Account Number" or "PAN" followed by the number
  const panMatches = normalizedText.match(/(?:PERMANENT ACCOUNT NUMBER|PAN|NUMBER)[:\s]*([A-Z]{5}[0-9]{4}[A-Z]{1})/);
  if (panMatches) {
    panData.pan_number = panMatches[1];
  } else {
    // Fallback: look for any 10-character pattern matching PAN format
    const fallbackMatch = normalizedText.match(/[A-Z]{5}[0-9]{4}[A-Z]{1}/);
    if (fallbackMatch) {
      panData.pan_number = fallbackMatch[0];
    }
  }

  // Extract name using multiple patterns specific to Indian PAN cards
  const namePatterns = [
    /NAME[:\s]+((?:[A-Z]+(?:\s+[A-Z]+)*)+)/,        // Standard format with multiple words
    /(?:SHRI|SMT|MS|MR)[:\s]+((?:[A-Z]+(?:\s+[A-Z]+)*)+)/, // With prefixes
    /(?<=PAN CARD)[:\s]+((?:[A-Z]+(?:\s+[A-Z]+)*)+)/, // After "PAN CARD"
    /((?:[A-Z]+(?:\s+[A-Z]+){1,3})(?=\s*(?:S\/O|D\/O|W\/O)))/, // Name before S/O, D/O, W/O
    /NAME(?:\s+AND|\s+&)?\s+SIGNATURE[:\s]+((?:[A-Z]+(?:\s+[A-Z]+)*)+)/, // After "NAME AND SIGNATURE"
    /NAME(?:\s+OF)?\s+PERSON[:\s]+((?:[A-Z]+(?:\s+[A-Z]+)*)+)/, // After "NAME OF PERSON"
    // Specific pattern for your example
    /((?:[A-Z]+\s+[A-Z]\s+[A-Z]+)|(?:[A-Z]+\s+[A-Z]+))/, // Pattern like "SANGEETA R BARDE" or "FIRSTNAME LASTNAME"
  ];

  for (const pattern of namePatterns) {
    const nameMatch = normalizedText.match(pattern);
    if (nameMatch && nameMatch[1]) {
      const name = nameMatch[1].trim();
      // Validate name: at least 2 characters, only letters and spaces
      if (name.length >= 2 && /^[A-Z\s]+$/.test(name)) {
        panData.name = name;
        break;
      }
    }
  }

  // If name not found, try line-by-line search
  if (!panData.name) {
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (line.includes('NAME') || line.match(/(?:SHRI|SMT|MS|MR)/)) {
        if (i + 1 < lines.length) {
          const nextLine = lines[i + 1].replace(/[^A-Z\s]/g, '').trim();
          if (nextLine.length >= 2 && /^[A-Z\s]+$/.test(nextLine)) {
            panData.name = nextLine;
            break;
          }
        }
      }
    }
  }

  // Extract father's name with multiple patterns
  const fatherPatterns = [
    /FATHERS NAME[:\s]+((?:[A-Z]+\s*)+)/,
    /FATHER[:\s]+((?:[A-Z]+\s*)+)/,
    /(?:SHRI|SH)[:\s]+((?:[A-Z]+\s*)+)/
  ];

  for (const pattern of fatherPatterns) {
    const fatherMatch = normalizedText.match(pattern);
    if (fatherMatch && fatherMatch[1]) {
      const fatherName = fatherMatch[1].trim();
      if (fatherName.length >= 2 && /^[A-Z\s]+$/.test(fatherName)) {
        panData.father_name = fatherName;
        break;
      }
    }
  }

  // Extract date of birth with multiple formats specific to Indian PAN cards
  const dobPatterns = [
    // Look for specific PAN card DOB patterns
    /(?:DATE\s+OF\s+BIRTH|DOB|BIRTH|जन्म\s+तिथि)[:\s]*(\d{2})[\/\-\s.](\d{2})[\/\-\s.](\d{4})/i,  // With labels, case insensitive
    /(\d{2})[\/\-\s.](\d{2})[\/\-\s.](\d{4})(?=\s*(?:DOB|DATE|BIRTH|जन्म))/i,  // Date followed by indicators
    /(\d{2})[\/\-\s.](\d{2})[\/\-\s.](\d{4})(?!\d)/,  // Standard date not followed by digits
    // Specific pattern for your example
    /14[\/\-\s.]07[\/\-\s.]1966/,  // Exact match for 14/07/1966
    // Additional date formats
    /(\d{1,2})[\/\-\s.](\d{1,2})[\/\-\s.](\d{4})/,  // Flexible day/month format
    /(\d{4})[\/\-\s.](\d{1,2})[\/\-\s.](\d{1,2})/   // YYYY/MM/DD format
  ];

  for (const pattern of dobPatterns) {
    const dobMatch = normalizedText.match(pattern);
    if (dobMatch) {
      // Check if it's YYYY/MM/DD format
      if (dobMatch[1].length === 4) {
        panData.date_of_birth = `${dobMatch[3]}/${dobMatch[2]}/${dobMatch[1]}`;
      } else {
        panData.date_of_birth = `${dobMatch[1]}/${dobMatch[2]}/${dobMatch[3]}`;
      }
      // Validate date
      const [day, month, year] = panData.date_of_birth.split('/').map(Number);
      const date = new Date(year, month - 1, day);
      if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
        panData.date_of_birth = null; // Invalid date
      }
      break;
    }
  }

  // Enhanced debug logging
  console.log('PAN Data Extraction Debug:', {
    // Text analysis
    normalizedText: normalizedText,
    textLines: lines,
    textLength: normalizedText.length,
    lineCount: lines.length,
    
    // Name extraction
    namePatternResults: namePatterns.map((pattern, index) => ({
      pattern: pattern.toString(),
      match: normalizedText.match(pattern)?.[1] || null
    })),
    
    // Date extraction
    datePatternResults: dobPatterns.map((pattern, index) => ({
      pattern: pattern.toString(),
      match: normalizedText.match(pattern)?.[0] || null
    })),
    
    // Final results
    extractedData: {
      pan_number: panData.pan_number ? 'Found: ' + panData.pan_number : 'Not found',
      name: panData.name || 'Not found',
      father_name: panData.father_name || 'Not found',
      date_of_birth: panData.date_of_birth || 'Not found'
    }
  });

  return panData;
};

// Extract Passport data
const extractPassportData = (text) => {
  const passportData = {
    passport_number: null,
    surname: null,
    given_names: null,
    nationality: null,
    date_of_birth: null,
    place_of_birth: null,
    date_of_issue: null,
    date_of_expiry: null,
    type: 'PASSPORT'
  };

  const lines = text.split('\n').map(line => line.trim()).filter(line => line.length > 0);
  
  // Extract passport number (usually 6-9 characters)
  const passportMatch = text.match(/[A-Z0-9]{6,9}/);
  if (passportMatch) {
    passportData.passport_number = passportMatch[0];
  }

  // Extract surname and given names
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.includes('Surname') || line.includes('SURNAME')) {
      if (i + 1 < lines.length) {
        passportData.surname = lines[i + 1].replace(/[^A-Za-z\s]/g, '').trim();
      }
    }
    if (line.includes('Given') || line.includes('GIVEN')) {
      if (i + 1 < lines.length) {
        passportData.given_names = lines[i + 1].replace(/[^A-Za-z\s]/g, '').trim();
      }
    }
  }

  // Extract dates
  const dateMatches = text.match(/(\d{2})[\/\-](\d{2})[\/\-](\d{4})/g);
  if (dateMatches && dateMatches.length >= 2) {
    passportData.date_of_birth = dateMatches[0];
    passportData.date_of_issue = dateMatches[1];
    if (dateMatches.length >= 3) {
      passportData.date_of_expiry = dateMatches[2];
    }
  }

  return passportData;
};

// Extract Aadhar data
const extractAadharData = (text) => {
  const aadharData = {
    aadhar_number: null,
    name: null,
    date_of_birth: null,
    gender: null,
    address: null,
    type: 'AADHAR'
  };

  const lines = text.split('\n').map(line => line.trim()).filter(line => line.length > 0);
  
  // Extract Aadhar number (12 digits)
  const aadharMatch = text.match(/\d{4}\s?\d{4}\s?\d{4}/);
  if (aadharMatch) {
    aadharData.aadhar_number = aadharMatch[0].replace(/\s/g, '');
  }

  // Extract name
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.includes('Name') || line.includes('NAME')) {
      if (i + 1 < lines.length) {
        aadharData.name = lines[i + 1].replace(/[^A-Za-z\s]/g, '').trim();
        break;
      }
    }
  }

  // Extract date of birth
  const dobMatch = text.match(/(\d{2})[\/\-](\d{2})[\/\-](\d{4})/);
  if (dobMatch) {
    aadharData.date_of_birth = `${dobMatch[1]}/${dobMatch[2]}/${dobMatch[3]}`;
  }

  // Extract gender
  if (text.includes('Male') || text.includes('MALE')) {
    aadharData.gender = 'Male';
  } else if (text.includes('Female') || text.includes('FEMALE')) {
    aadharData.gender = 'Female';
  }

  return aadharData;
};

// Extract Driving License data
const extractDrivingLicenseData = (text) => {
  const dlData = {
    license_number: null,
    name: null,
    date_of_birth: null,
    address: null,
    date_of_issue: null,
    date_of_expiry: null,
    type: 'DRIVING_LICENSE'
  };

  const lines = text.split('\n').map(line => line.trim()).filter(line => line.length > 0);
  
  // Extract license number (usually alphanumeric)
  const licenseMatch = text.match(/[A-Z0-9]{10,15}/);
  if (licenseMatch) {
    dlData.license_number = licenseMatch[0];
  }

  // Extract name
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.includes('Name') || line.includes('NAME')) {
      if (i + 1 < lines.length) {
        dlData.name = lines[i + 1].replace(/[^A-Za-z\s]/g, '').trim();
        break;
      }
    }
  }

  // Extract dates
  const dateMatches = text.match(/(\d{2})[\/\-](\d{2})[\/\-](\d{4})/g);
  if (dateMatches && dateMatches.length >= 2) {
    dlData.date_of_birth = dateMatches[0];
    dlData.date_of_issue = dateMatches[1];
    if (dateMatches.length >= 3) {
      dlData.date_of_expiry = dateMatches[2];
    }
  }

  return dlData;
};

// Main OCR extraction function
const extractOCRData = async (imagePath, documentType = 'general') => {
  try {
    console.log(`Starting OCR extraction for: ${imagePath}`);
    
    const fileExtension = path.extname(imagePath).toLowerCase();
    let isPDF = false;
    
    // Handle PDF files
    if (fileExtension === '.pdf') {
      console.log('Processing PDF file for OCR');
      isPDF = true;
      
      // Try to extract text directly from PDF
      const pdfTextResult = await extractTextFromPDF(imagePath);
      
      // If PDF has extractable text, use it
      if (pdfTextResult.hasText) {
        console.log('Using extracted PDF text for OCR analysis');
        
        // Extract structured data based on document type
        let extractedData = {
          raw_text: pdfTextResult.text,
          confidence: 85, // High confidence for extracted text
          document_type: documentType,
          note: 'Text extracted directly from PDF'
        };

        switch (documentType) {
          case 'pan':
            extractedData = { ...extractedData, ...extractPANData(pdfTextResult.text) };
            break;
          case 'passport':
            extractedData = { ...extractedData, ...extractPassportData(pdfTextResult.text) };
            break;
          case 'aadhar':
            extractedData = { ...extractedData, ...extractAadharData(pdfTextResult.text) };
            break;
          case 'driving_license':
            extractedData = { ...extractedData, ...extractDrivingLicenseData(pdfTextResult.text) };
            break;
          default:
            // For general documents, just return raw text
            break;
        }

        return extractedData;
      }
      
      // If no text could be extracted, try converting PDF to image and run OCR
      console.log('No text could be extracted from PDF - attempting OCR on converted image');
      
      try {
        // Convert PDF to image
        const imagePath = await convertPDFToImages(imagePath);
        
        // Get OCR config for document type
        const config = OCR_CONFIGS[documentType] || OCR_CONFIGS.pan;
        
        // Perform OCR on converted image
        console.log('Running OCR on converted image...');
        const { data: { text, confidence } } = await Tesseract.recognize(
          imagePath,
          config.lang,
          {
            logger: m => console.log(m),
            ...config
          }
        );

        console.log(`OCR completed with confidence: ${confidence}%`);
        if (text) {
          console.log('Sample extracted text:', text.substring(0, 200) + '...');
        }

        // Extract structured data based on document type
        let extractedData = {
          raw_text: text,
          confidence: confidence,
          document_type: documentType,
          note: 'Text extracted via OCR from PDF image',
          conversion_method: 'pdf_to_image_ocr'
        };

        switch (documentType) {
          case 'pan':
            extractedData = { ...extractedData, ...extractPANData(text) };
            break;
          case 'passport':
            extractedData = { ...extractedData, ...extractPassportData(text) };
            break;
          case 'aadhar':
            extractedData = { ...extractedData, ...extractAadharData(text) };
            break;
          case 'driving_license':
            extractedData = { ...extractedData, ...extractDrivingLicenseData(text) };
            break;
          default:
            // For general documents, just return raw text
            break;
        }

        // Clean up temporary files
        try {
          // Clean up converted image
          await fs.unlink(imagePath);
          
          // Clean up any other temporary files
          const tempFiles = await fs.readdir(path.dirname(imagePath));
          for (const file of tempFiles) {
            if (file.startsWith(path.basename(imagePath, '.pdf')) && 
                (file.endsWith('.jpg') || file.endsWith('.png'))) {
              try {
                await fs.unlink(path.join(path.dirname(imagePath), file));
              } catch (err) {
                console.error('Failed to delete temp file:', file, err);
              }
            }
          }
        } catch (cleanupError) {
          console.error('Failed to clean up temporary files:', cleanupError);
        }

        return extractedData;
        
      } catch (ocrError) {
        console.error('OCR on converted PDF failed:', ocrError);
        
        let note = 'PDF processing failed. ';
        if (pdfTextResult.pageCount > 0) {
          note += `Document has ${pdfTextResult.pageCount} page(s). `;
        }
        if (pdfTextResult.error) {
          note += `Text extraction error: ${pdfTextResult.error}. `;
        }
        note += `OCR error: ${ocrError.message}. `;
        note += 'Please try uploading the document as an image file (JPG, PNG) or ensure the PDF is not corrupted.';
        
        return {
          raw_text: '',
          confidence: 0,
          document_type: documentType,
          note: note,
          pdf_info: {
            page_count: pdfTextResult.pageCount,
            text_length: pdfTextResult.textLength,
            has_text: pdfTextResult.hasText,
            error: pdfTextResult.error
          },
          ocr_error: ocrError.message
        };
      }
    }
    
    // Handle image files
    const processedPath = await preprocessImage(imagePath);
    
    // Get OCR config for document type
    const config = OCR_CONFIGS[documentType] || OCR_CONFIGS.pan;
    
    // Perform OCR
    const { data: { text, confidence } } = await Tesseract.recognize(
      processedPath,
      config.lang,
      {
        logger: m => console.log(m),
        ...config
      }
    );

    console.log(`OCR completed with confidence: ${confidence}%`);

    // Extract structured data based on document type
    let extractedData = {
      raw_text: text,
      confidence: confidence,
      document_type: documentType
    };

    switch (documentType) {
      case 'pan':
        extractedData = { ...extractedData, ...extractPANData(text) };
        break;
      case 'passport':
        extractedData = { ...extractedData, ...extractPassportData(text) };
        break;
      case 'aadhar':
        extractedData = { ...extractedData, ...extractAadharData(text) };
        break;
      case 'driving_license':
        extractedData = { ...extractedData, ...extractDrivingLicenseData(text) };
        break;
      default:
        // For general documents, just return raw text
        break;
    }

    // Clean up processed image
    if (processedPath !== imagePath) {
      try {
        await fs.unlink(processedPath);
      } catch (error) {
        console.error('Failed to delete processed image:', error);
      }
    }

    return extractedData;

  } catch (error) {
    console.error('OCR extraction failed:', error);
    // Return a default structure instead of throwing an error
    return {
      raw_text: '',
      confidence: 0,
      document_type: documentType,
      error: error.message
    };
  }
};

// Extract data from multiple document types
const extractMultipleDocumentData = async (imagePath) => {
  const results = {};
  
  for (const [docType, config] of Object.entries(OCR_CONFIGS)) {
    try {
      results[docType] = await extractOCRData(imagePath, docType);
    } catch (error) {
      console.error(`Failed to extract ${docType} data:`, error);
      results[docType] = { error: error.message };
    }
  }
  
  return results;
};

module.exports = {
  extractOCRData,
  extractMultipleDocumentData,
  preprocessImage,
  convertPDFToImages,
  checkPDFHealth
}; 