const mongoose = require("mongoose");

const noteSchema = new mongoose.Schema({
  title: {
    type: String,
  },
  text: {
    type: String,
  },
});

const Note = mongoose.model("Note", noteSchema);

export default Note;
