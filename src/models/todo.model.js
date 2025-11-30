const mongoose = require("mongoose");

const todoSchema = new mongoose.Schema({
  text: {
    type: [
      {
        type: String,
      },
    ],
  },
});

const Todo = mongoose.model("Todo", todoSchema);

export default Todo;
