const supabase = require('./supabase');

async function downloadFile(storagePath) {
    const { data, error } = await supabase.storage
        .from('documents')
        .download(storagePath);

    if (error) {
        throw error;
    }

    const arrayBuffer = await data.arrayBuffer();

    return Buffer.from(arrayBuffer);
}

module.exports = {
    downloadFile,
};