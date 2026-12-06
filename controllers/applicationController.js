const fs = require("fs");
const Application = require("../models/Application");
const Job = require("../models/Job");
const { evaluateResume } = require("../services/resumeEvaluation/resumeEvaluationEngine");

const extractPdfTextSafe = async (filePath) => {
  try {
    const pdfParsePkg = require("pdf-parse");
    const dataBuffer = fs.readFileSync(filePath);
    if (typeof pdfParsePkg === "function") {
      const pdfData = await pdfParsePkg(dataBuffer);
      return pdfData.text || "";
    }
    if (pdfParsePkg.PDFParse) {
      const parser = new pdfParsePkg.PDFParse({ data: dataBuffer });
      try {
        const result = await parser.getText();
        return result.text || "";
      } finally {
        if (typeof parser.destroy === "function") {
          await parser.destroy().catch(() => {});
        }
      }
    }
  } catch {
    return "";
  }
  return "";
};

// Then rest of your code...
// Apply for jobs and manage applications.

const applyJob = async (req, res) => {
  try {
    const userId = req.user._id;
    const { jobId } = req.body;

    const existingApplication = await Application.findOne({
      userId,
      jobId,
    });

    if (existingApplication) {
      return res.status(400).json({
        success: false,
        message: "You already applied for this job",
      });
    }

    const application = await Application.create({
      userId,
      jobId,
    });

    res.status(201).json({
      success: true,
      message: "Job applied successfully",
      application,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};
const getAllApplications = async (req, res) => {
  try {
    const sortByAi = req.query.sort === "aiMatch";
    const applications = await Application.find()
      .populate("userId")
      .populate("jobId")
      .sort(sortByAi ? { aiMatchScore: -1, createdAt: -1 } : { createdAt: -1 });

    res.status(200).json({
      success: true,
      count: applications.length,
      applications,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server Error",
      error: error.message,
    });
  }
};

const getUserApplications = async (req, res) => {
  try {
    const userId = req.user._id;
    const applications = await Application.find({
      userId,
    }).populate("jobId"); // This requires Job model to be registered

    res.status(200).json({
      success: true,
      count: applications.length,
      applications,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};
// A user applies for a job.
const updateApplicationStatus = async (req, res) => {
  try {
    const applicationId = req.params.id;
    const { status } = req.body;
    const application = await Application.findByIdAndUpdate(
      applicationId,
      { status },
      { returnDocument: "after" },
    );
    if (!application) {
      return res.status(404).json({
        success: false,
        message: "Application not found",
      });
    }
    res.status(200).json({
      success: true,
      message: "status updated successfully",
      application,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Sever error",
      error: error.message,
    });
  }
};
const submitApplication = async (req, res) => {
  try {
    const { fullName, email, phone, coverLetter, jobId } = req.body;
    const resumePath = req.file ? req.file.path : null;

    // Validate required fields
    if (!fullName || !email || !phone || !jobId) {
      return res.status(400).json({
        success: false,
        message: "fullName, email, phone, and jobId are required",
      });
    }

    if (!resumePath) {
      return res.status(400).json({
        success: false,
        message: "Resume file is required",
      });
    }

    // Check if job exists
    const job = await Job.findById(jobId);
    if (!job) {
      return res.status(404).json({
        success: false,
        message: "Job not found",
      });
    }

    console.log("✅ Job found:", job.title);

    // Get userId from authenticated user (if auth middleware is used)
    const userId = req.user ? req.user._id : null;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "User authentication required",
      });
    }

    // Check for duplicate application
    const existingApplication = await Application.findOne({
      userId,
      jobId,
    });

    if (existingApplication) {
      return res.status(400).json({
        success: false,
        message: "You have already applied for this job",
      });
    }

    // Compute deterministic AI Job Match Score against the target job
    let aiMatchScore = null;
    let resumeQualityScore = null;
    let matchedSkills = [];
    let missingSkills = [];

    const extractedText = await extractPdfTextSafe(resumePath);
    if (extractedText && extractedText.trim().length >= 20) {
      try {
        const evaluation = evaluateResume(extractedText, {
          description: job.description,
          requiredSkills: Array.isArray(job.requirements) ? job.requirements : [],
        });
        resumeQualityScore = evaluation.overallScore ?? null;
        if (evaluation.jobMatch) {
          aiMatchScore = evaluation.jobMatch.jobMatchScore ?? null;
          matchedSkills = evaluation.jobMatch.matchBreakdown?.skillAlignment?.matchedSkills || [];
          missingSkills = evaluation.jobMatch.matchBreakdown?.skillAlignment?.missingSkills || [];
        }
      } catch {
        // Non-blocking: application proceeds even if evaluation fails
      }
    }

    // Create application
    const application = await Application.create({
      userId,
      jobId,
      fullName,
      email,
      phone,
      coverLetter: coverLetter || "",
      resume: resumePath,
      status: "Applied",
      aiMatchScore,
      resumeQualityScore,
      matchedSkills,
      missingSkills,
    });

    console.log("✅ Application created successfully");
    res.status(201).json({
      success: true,
      message: "Application submitted successfully",
      application,
    });
  } catch (error) {
    console.log("Error:", error.message);

    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};
module.exports = {
  applyJob,
  getAllApplications,
  getUserApplications,
  updateApplicationStatus, //A user applies for a job.
  submitApplication,
};
