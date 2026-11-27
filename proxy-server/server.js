
require('dotenv').config();

const express = require('express');
const cors = require('cors');
const axios = require('axios');

const supabase = require('./services/supabase');
const { downloadFile } = require('./services/storage.service');
const { extractText } = require('./services/parser.service');
const { processDocument } = require('./services/document.service');

const app = express();




app.use(cors({
  origin: [
    'http://localhost:4200',
    'https://content-tool-app.netlify.app'
  ]
}));
app.use(express.json({ limit: '10mb' }));

app.post('/api/claude', async (req, res) => {
  try {
    const response = await axios.post(
      'https://api.anthropic.com/v1/messages',
      req.body,
      {
        headers: {
          'x-api-key': process.env.ANTHROPIC_API_KEY,
          'anthropic-version': '2023-06-01',
          'content-type': 'application/json',
        },
      }
    );

    res.json(response.data);
  } catch (error) {
    console.error(error.response?.data || error.message);

    res.status(error.response?.status || 500).json({
      error: error.response?.data || error.message,
    });
  }
});


// Создание задачи генерации изображения
app.post('/api/image/generate', async (req, res) => {
  try {
    const { prompt } = req.body;

    if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
      return res.status(400).json({
        success: false,
        error: 'Необходимо передать prompt'
      });
    }

    console.log('APIPASS KEY:', {
      exists: !!process.env.APIPASS_API_KEY,
      length: process.env.APIPASS_API_KEY?.length,
      prefix: process.env.APIPASS_API_KEY?.slice(0, 8)
    });

    const response = await axios.post(
        'https://api.apipass.dev/api/v1/jobs/createTask',
        {
          model: 'google/nano-banana-2',
          input: {
            prompt: prompt.trim(),
            aspect_ratio: '1:1',
            resolution: '1K',
            output_format: 'jpg'
          }
        },
        {
          headers: {
            Authorization: `Bearer ${process.env.APIPASS_API_KEY}`,
            'Content-Type': 'application/json'
          }
        }
    );



    res.json({
      success: true,
      taskId: response.data.data.taskId
    });

  } catch (error) {
    console.error('Nano Banana create error:', error.response?.data || error.message);

    res.status(error.response?.status || 500).json({
      success: false,
      error: error.response?.data || error.message
    });
  }
});


// Проверка статуса генерации изображения
app.get('/api/image/status/:taskId', async (req, res) => {
  try {
    const { taskId } = req.params;

    const response = await axios.get(
        'https://api.apipass.dev/api/v1/jobs/recordInfo',
        {
          params: { taskId },
          headers: {
            Authorization: `Bearer ${process.env.APIPASS_API_KEY}`
          }
        }
    );

    const task = response.data.data;

    let imageUrl = null;

    if (task.state === 'success' && task.resultJson) {
      const result = typeof task.resultJson === 'string'
          ? JSON.parse(task.resultJson)
          : task.resultJson;

      imageUrl = result?.resultUrls?.[0] || null;
    }

    res.json({
      success: true,
      state: task.state,
      imageUrl,
      error: task.failMsg || null
    });

  } catch (error) {
    console.error('Nano Banana status error:', error.response?.data || error.message);

    res.status(error.response?.status || 500).json({
      success: false,
      error: error.response?.data || error.message
    });
  }
});


//---------
/*app.get('/api/test-supabase', async (req, res) => {

  const { data, error } = await supabase
      .from('documents')
      .select('*')
      .limit(1);

  if (error) {
    return res.status(500).json(error);
  }

  res.json(data);

});*/
//------------
app.get('/api/test-download', async (req, res) => {
  try {
    const storagePath =
        'a4de6bbb-c2b7-450f-8f81-d3186aab9cee/1785062435340_tekst.txt';

    const fileBuffer = await downloadFile(storagePath);

    res.json({
      success: true,
      size: fileBuffer.length,
      text: fileBuffer.toString('utf-8')
    });

  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});
//-----------
app.get('/api/test-parse', async (req, res) => {
  try {
    const storagePath =
        'a4de6bbb-c2b7-450f-8f81-d3186aab9cee/1785062435340_tekst.txt';

    const fileBuffer = await downloadFile(storagePath);

    const text = await extractText(fileBuffer, 'txt');

    res.json({
      success: true,
      text
    });

  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});
//----------------

app.get('/api/test-process-documents', async (req, res) => {
  try {

    const { data, error } = await supabase
        .from('documents')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(3);


    if (error) {
      throw error;
    }


    const results = [];

    for (const document of data) {
      const processed = await processDocument(document);
      results.push(processed);
    }


    res.json({
      success: true,
      documents: results
    });


  } catch (error) {

    console.error(error);

    res.status(500).json({
      success: false,
      error: error.message
    });

  }
});
//-----------

app.post('/api/documents/process/:id', async (req, res) => {
  try {

    const { id } = req.params;


    const { data: document, error } = await supabase
        .from('documents')
        .select('*')
        .eq('id', id)
        .single();


    if (error) {
      throw error;
    }


    const processedDocument = await processDocument(document);


    res.json({
      success: true,
      document: processedDocument
    });


  } catch (error) {

    console.error(error);

    res.status(500).json({
      success: false,
      error: error.message
    });

  }
});
//---------------------

const port = process.env.PORT || 3000;

app.listen(port, () => {
  console.log(`Backend server started on port ${port}`);
});
