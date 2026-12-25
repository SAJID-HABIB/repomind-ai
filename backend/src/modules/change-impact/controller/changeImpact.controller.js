import { analyzeChangeImpact } from "../service/changeImpact.service.js";
function changeImpactController(req, res, next) {
  try {
    const { files, changedFiles } = req.body;

    const result = analyzeChangeImpact(files, changedFiles);

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

export { changeImpactController };