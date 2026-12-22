const Counter = require('../models/Counter');

const generateSequenceId = async (name, prefix) => {
  const year = new Date().getFullYear();

  const counter = await Counter.findOneAndUpdate(
    { name: `${prefix}-${year}` },
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  );

  return `${prefix}-${year}-${String(counter.seq).padStart(6, '0')}`;
};

module.exports = generateSequenceId;