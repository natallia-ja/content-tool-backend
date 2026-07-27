const supabase = require('./supabase');
const { downloadFile } = require('./storage.service');
const { extractText } = require('./parser.service');


async function processDocument(document) {

    const fileBuffer = await downloadFile(
        document.storage_path
    );

    const text = await extractText(
        fileBuffer,
        document.file_type
    );


    const { data, error } = await supabase
        .from('documents')
        .update({
            content: text
        })
        .eq('id', document.id)
        .select()
        .single();


    if (error) {
        throw error;
    }

    return data;
}


module.exports = {
    processDocument
};