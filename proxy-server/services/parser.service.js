const { PDFParse } = require('pdf-parse');
const mammoth = require('mammoth');


async function extractText(buffer, fileType) {

    switch (fileType) {

        case 'txt':
            return buffer.toString('utf-8');


        case 'pdf':
            const parser = new PDFParse({
                data: buffer
            });

            const result = await parser.getText();

            return result.text;


        case 'word':
            const docxResult = await mammoth.extractRawText({
                buffer
            });

            return docxResult.value;


        default:
            throw new Error(`Unsupported file type: ${fileType}`);
    }
}


module.exports = {
    extractText
};