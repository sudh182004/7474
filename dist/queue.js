"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __generator = (this && this.__generator) || function (thisArg, body) {
    var _ = { label: 0, sent: function() { if (t[0] & 1) throw t[1]; return t[1]; }, trys: [], ops: [] }, f, y, t, g = Object.create((typeof Iterator === "function" ? Iterator : Object).prototype);
    return g.next = verb(0), g["throw"] = verb(1), g["return"] = verb(2), typeof Symbol === "function" && (g[Symbol.iterator] = function() { return this; }), g;
    function verb(n) { return function (v) { return step([n, v]); }; }
    function step(op) {
        if (f) throw new TypeError("Generator is already executing.");
        while (g && (g = 0, op[0] && (_ = 0)), _) try {
            if (f = 1, y && (t = op[0] & 2 ? y["return"] : op[0] ? y["throw"] || ((t = y["return"]) && t.call(y), 0) : y.next) && !(t = t.call(y, op[1])).done) return t;
            if (y = 0, t) op = [op[0] & 2, t.value];
            switch (op[0]) {
                case 0: case 1: t = op; break;
                case 4: _.label++; return { value: op[1], done: false };
                case 5: _.label++; y = op[1]; op = [0]; continue;
                case 7: op = _.ops.pop(); _.trys.pop(); continue;
                default:
                    if (!(t = _.trys, t = t.length > 0 && t[t.length - 1]) && (op[0] === 6 || op[0] === 2)) { _ = 0; continue; }
                    if (op[0] === 3 && (!t || (op[1] > t[0] && op[1] < t[3]))) { _.label = op[1]; break; }
                    if (op[0] === 6 && _.label < t[1]) { _.label = t[1]; t = op; break; }
                    if (t && _.label < t[2]) { _.label = t[2]; _.ops.push(op); break; }
                    if (t[2]) _.ops.pop();
                    _.trys.pop(); continue;
            }
            op = body.call(thisArg, _);
        } catch (e) { op = [6, e]; y = 0; } finally { f = t = 0; }
        if (op[0] & 5) throw op[1]; return { value: op[0] ? op[1] : void 0, done: true };
    }
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.worker = exports.queue = void 0;
var bullmq_1 = require("bullmq");
var ioredis_1 = __importDefault(require("ioredis"));
var fluent_ffmpeg_1 = __importDefault(require("fluent-ffmpeg"));
var fs_1 = __importDefault(require("fs"));
var path_1 = __importDefault(require("path"));
var os_1 = __importDefault(require("os"));
var https_1 = __importDefault(require("https"));
var drizzleClient_1 = require("./db/drizzleClient");
var schema_1 = require("./db/schema");
var drizzle_orm_1 = require("drizzle-orm");
var cloudinary_1 = __importDefault(require("./cloudinary"));
var connection = new ioredis_1.default(process.env.REDIS_URL, { maxRetriesPerRequest: null });
exports.queue = new bullmq_1.Queue("video-queue", { connection: connection });
exports.worker = new bullmq_1.Worker("video-queue", function (job) { return __awaiter(void 0, void 0, void 0, function () {
    var _a, videoId, filePath, client, claimRes, tmpDir, inPath, outPath, uploadResult, err_1, finalUrl;
    var _b;
    return __generator(this, function (_c) {
        switch (_c.label) {
            case 0:
                _a = job.data, videoId = _a.videoId, filePath = _a.filePath;
                return [4 /*yield*/, drizzleClient_1.pool.connect()];
            case 1:
                client = _c.sent();
                return [4 /*yield*/, client.query("UPDATE video_jobs SET status = $1 WHERE id = $2 AND status = $3 RETURNING id", ["processing", videoId, "queued"])];
            case 2:
                claimRes = _c.sent();
                client.release();
                if (claimRes.rowCount === 0) {
                    // Job was already claimed or not in queued state — skip
                    console.log("Job ".concat(videoId, " already claimed or not queued. Skipping."));
                    return [2 /*return*/];
                }
                tmpDir = os_1.default.tmpdir();
                inPath = path_1.default.join(tmpDir, "in-".concat(videoId, "-").concat(Date.now()) + path_1.default.extname(filePath));
                outPath = path_1.default.join(tmpDir, "out-".concat(videoId, "-").concat(Date.now()) + path_1.default.extname(filePath));
                // download remote file
                return [4 /*yield*/, new Promise(function (resolve, reject) {
                        var req = https_1.default.get(filePath, function (res) {
                            if (res.statusCode && res.statusCode >= 400) {
                                return reject(new Error("Failed to download file: ".concat(res.statusCode)));
                            }
                            var fileStream = fs_1.default.createWriteStream(inPath);
                            res.pipe(fileStream);
                            fileStream.on("finish", function () { return fileStream.close(function () { return resolve(); }); });
                            fileStream.on("error", function (err) { return reject(err); });
                        });
                        req.on("error", function (err) { return reject(err); });
                    })];
            case 3:
                // download remote file
                _c.sent();
                // Remove silences using FFmpeg
                return [4 /*yield*/, new Promise(function (resolve, reject) {
                        (0, fluent_ffmpeg_1.default)(inPath)
                            .outputOptions([
                            '-af silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.5:stop_periods=-1:stop_threshold=-50dB:stop_silence=0.5'
                        ])
                            .save(outPath)
                            .on("end", function () { return resolve(); })
                            .on("error", function (err) { return reject(err); });
                    })];
            case 4:
                // Remove silences using FFmpeg
                _c.sent();
                uploadResult = null;
                _c.label = 5;
            case 5:
                _c.trys.push([5, 7, , 9]);
                return [4 /*yield*/, new Promise(function (resolve, reject) {
                        cloudinary_1.default.uploader.upload(outPath, { resource_type: "video", folder: "silenceremover/processed" }, function (err, result) {
                            if (err)
                                return reject(err);
                            resolve(result);
                        });
                    })];
            case 6:
                uploadResult = _c.sent();
                return [3 /*break*/, 9];
            case 7:
                err_1 = _c.sent();
                console.error("Cloudinary upload failed:", err_1);
                // still mark job as failed
                return [4 /*yield*/, drizzleClient_1.db.update(schema_1.video_jobs).set({ status: "failed" }).where((0, drizzle_orm_1.eq)(schema_1.video_jobs.id, videoId))];
            case 8:
                // still mark job as failed
                _c.sent();
                // cleanup
                try {
                    fs_1.default.unlinkSync(inPath);
                }
                catch (e) { }
                try {
                    fs_1.default.unlinkSync(outPath);
                }
                catch (e) { }
                throw err_1;
            case 9:
                finalUrl = (_b = uploadResult === null || uploadResult === void 0 ? void 0 : uploadResult.secure_url) !== null && _b !== void 0 ? _b : outPath;
                // Update DB: mark job processed and set output URL
                return [4 /*yield*/, drizzleClient_1.db.update(schema_1.video_jobs)
                        .set({ processed: true, output_url: finalUrl, status: "processed", processed_at: new Date() })
                        .where((0, drizzle_orm_1.eq)(schema_1.video_jobs.id, videoId))];
            case 10:
                // Update DB: mark job processed and set output URL
                _c.sent();
                // done
                return [2 /*return*/];
        }
    });
}); }, { connection: connection });
