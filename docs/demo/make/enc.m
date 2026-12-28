#import <AVFoundation/AVFoundation.h>
#import <CoreVideo/CoreVideo.h>
#import <Foundation/Foundation.h>
#include <unistd.h>
// enc video out.mp4 W H FPS bitrate   : 표준 입력의 BGRA 프레임을 H.264로 만든다
// enc mux video.mp4 audio.m4a out.mp4 : 영상과 소리를 다시 인코딩하지 않고 합친다
// enc info file.mp4                   : 길이와 트랙을 보여 준다
static int mux(NSString *vp, NSString *ap, NSString *op) {
  AVURLAsset *v = [AVURLAsset assetWithURL:[NSURL fileURLWithPath:vp]], *a = [AVURLAsset assetWithURL:[NSURL fileURLWithPath:ap]];
  AVMutableComposition *c = [AVMutableComposition composition]; NSError *e = nil;
  AVMutableCompositionTrack *vt = [c addMutableTrackWithMediaType:AVMediaTypeVideo preferredTrackID:kCMPersistentTrackID_Invalid];
  [vt insertTimeRange:CMTimeRangeMake(kCMTimeZero, v.duration) ofTrack:[v tracksWithMediaType:AVMediaTypeVideo][0] atTime:kCMTimeZero error:&e];
  AVMutableCompositionTrack *at = [c addMutableTrackWithMediaType:AVMediaTypeAudio preferredTrackID:kCMPersistentTrackID_Invalid];
  CMTime d = CMTimeMinimum(v.duration, a.duration);
  [at insertTimeRange:CMTimeRangeMake(kCMTimeZero, d) ofTrack:[a tracksWithMediaType:AVMediaTypeAudio][0] atTime:kCMTimeZero error:&e];
  if (e) { NSLog(@"합치기 준비 실패: %@", e); return 1; }
  [[NSFileManager defaultManager] removeItemAtPath:op error:nil];
  AVAssetExportSession *x = [[AVAssetExportSession alloc] initWithAsset:c presetName:AVAssetExportPresetPassthrough];
  x.outputURL = [NSURL fileURLWithPath:op]; x.outputFileType = AVFileTypeMPEG4; x.shouldOptimizeForNetworkUse = YES;
  dispatch_semaphore_t s = dispatch_semaphore_create(0);
  [x exportAsynchronouslyWithCompletionHandler:^{ dispatch_semaphore_signal(s); }];
  dispatch_semaphore_wait(s, DISPATCH_TIME_FOREVER);
  if (x.status != AVAssetExportSessionStatusCompleted) { NSLog(@"합치기 실패: %@", x.error); return 1; }
  printf("합치기 완료\n"); return 0;
}
static int info(NSString *p) {
  AVURLAsset *a = [AVURLAsset assetWithURL:[NSURL fileURLWithPath:p]];
  printf("길이 %.2f초\n", CMTimeGetSeconds(a.duration));
  for (AVAssetTrack *t in a.tracks) {
    printf("트랙 %s %.2f초 %.0fx%.0f %.1ffps %.0fkbps\n", t.mediaType.UTF8String, CMTimeGetSeconds(t.timeRange.duration), t.naturalSize.width, t.naturalSize.height, t.nominalFrameRate, t.estimatedDataRate / 1000);
  }
  return 0;
}
int main(int argc, const char **argv) {
  @autoreleasepool {
    if (argc >= 5 && !strcmp(argv[1], "mux")) return mux(@(argv[2]), @(argv[3]), @(argv[4]));
    if (argc >= 3 && !strcmp(argv[1], "info")) return info(@(argv[2]));
    if (argc < 7) { fprintf(stderr, "사용법을 확인하세요\n"); return 2; }
    NSString *op = @(argv[2]); int W = atoi(argv[3]), H = atoi(argv[4]), FPS = atoi(argv[5]), BR = atoi(argv[6]);
    [[NSFileManager defaultManager] removeItemAtPath:op error:nil];
    NSError *err = nil;
    AVAssetWriter *writer = [AVAssetWriter assetWriterWithURL:[NSURL fileURLWithPath:op] fileType:AVFileTypeMPEG4 error:&err];
    AVAssetWriterInput *input = [AVAssetWriterInput assetWriterInputWithMediaType:AVMediaTypeVideo outputSettings:@{
      AVVideoCodecKey: AVVideoCodecTypeH264, AVVideoWidthKey: @(W), AVVideoHeightKey: @(H),
      AVVideoColorPropertiesKey: @{AVVideoColorPrimariesKey: AVVideoColorPrimaries_ITU_R_709_2, AVVideoTransferFunctionKey: AVVideoTransferFunction_ITU_R_709_2, AVVideoYCbCrMatrixKey: AVVideoYCbCrMatrix_ITU_R_709_2},
      AVVideoCompressionPropertiesKey: @{AVVideoAverageBitRateKey: @(BR), AVVideoMaxKeyFrameIntervalKey: @(FPS * 2), AVVideoProfileLevelKey: AVVideoProfileLevelH264HighAutoLevel, AVVideoExpectedSourceFrameRateKey: @(FPS)}}];
    input.expectsMediaDataInRealTime = NO;
    AVAssetWriterInputPixelBufferAdaptor *ad = [AVAssetWriterInputPixelBufferAdaptor assetWriterInputPixelBufferAdaptorWithAssetWriterInput:input sourcePixelBufferAttributes:@{
      (id)kCVPixelBufferPixelFormatTypeKey: @(kCVPixelFormatType_32BGRA), (id)kCVPixelBufferWidthKey: @(W), (id)kCVPixelBufferHeightKey: @(H)}];
    [writer addInput:input];
    if (![writer startWriting]) { NSLog(@"시작 실패: %@", writer.error); return 1; }
    [writer startSessionAtSourceTime:kCMTimeZero];
    size_t fb = (size_t)W * H * 4; uint8_t *buf = malloc(fb); int64_t n = 0;
    for (;;) {
      size_t got = 0;
      while (got < fb) { ssize_t r = read(0, buf + got, fb - got); if (r <= 0) break; got += (size_t)r; }
      if (got < fb) break;
      CVPixelBufferRef pb = NULL;
      if (CVPixelBufferPoolCreatePixelBuffer(NULL, ad.pixelBufferPool, &pb) != kCVReturnSuccess) { NSLog(@"버퍼 실패"); return 1; }
      CVPixelBufferLockBaseAddress(pb, 0);
      uint8_t *dst = CVPixelBufferGetBaseAddress(pb); size_t bpr = CVPixelBufferGetBytesPerRow(pb);
      for (int y = 0; y < H; y++) memcpy(dst + y * bpr, buf + (size_t)y * W * 4, (size_t)W * 4);
      CVPixelBufferUnlockBaseAddress(pb, 0);
      while (!input.isReadyForMoreMediaData) usleep(2000);
      if (![ad appendPixelBuffer:pb withPresentationTime:CMTimeMake(n, FPS)]) { NSLog(@"프레임 실패: %@", writer.error); return 1; }
      CVPixelBufferRelease(pb); n++;
    }
    [input markAsFinished]; [writer endSessionAtSourceTime:CMTimeMake(n, FPS)];
    dispatch_semaphore_t s = dispatch_semaphore_create(0);
    [writer finishWritingWithCompletionHandler:^{ dispatch_semaphore_signal(s); }];
    dispatch_semaphore_wait(s, DISPATCH_TIME_FOREVER);
    printf("%s %lld장 %.2f초\n", writer.status == AVAssetWriterStatusCompleted ? "영상 완료" : "영상 실패", n, (double)n / FPS);
    return writer.status == AVAssetWriterStatusCompleted ? 0 : 1;
  }
}
