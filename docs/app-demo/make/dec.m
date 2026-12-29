#import <AVFoundation/AVFoundation.h>
#include <unistd.h>
// 앱 화면 녹화에서 그림을 꺼낸다(맥 전용)
// dec times f.mov            : 프레임 시각 목록
// dec raw f.mov W H FPS A B  : A~B초를 FPS로 고르게 뽑아 BGRA로 내보낸다
int main(int c,char**v){@autoreleasepool{
 AVURLAsset*a=[AVURLAsset assetWithURL:[NSURL fileURLWithPath:@(v[2])]]; AVAssetTrack*t=[a tracksWithMediaType:AVMediaTypeVideo][0];
 BOOL raw=!strcmp(v[1],"raw"); NSError*e; AVAssetReader*r=[AVAssetReader assetReaderWithAsset:a error:&e];
 NSMutableDictionary*o=[@{(id)kCVPixelBufferPixelFormatTypeKey:@(kCVPixelFormatType_32BGRA)} mutableCopy]; int W=0,H=0; double F=30,A=0,B=1e9;
 if(raw){W=atoi(v[3]);H=atoi(v[4]);F=atof(v[5]);A=atof(v[6]);B=atof(v[7]);o[(id)kCVPixelBufferWidthKey]=@(W);o[(id)kCVPixelBufferHeightKey]=@(H);}
 AVAssetReaderTrackOutput*x=[AVAssetReaderTrackOutput assetReaderTrackOutputWithTrack:t outputSettings:raw?o:nil]; [r addOutput:x];
 if(!raw)fprintf(stderr,"%.0fx%.0f %.2fs\n",t.naturalSize.width,t.naturalSize.height,CMTimeGetSeconds(a.duration));
 B=MIN(B,CMTimeGetSeconds(a.duration)); if(raw){double q=MAX(0,A-2);r.timeRange=CMTimeRangeMake(CMTimeMakeWithSeconds(q,600),CMTimeMakeWithSeconds(B-q+0.1,600));} [r startReading]; CMSampleBufferRef s; long n=0; uint8_t*cur=raw?malloc((size_t)W*H*4):0; BOOL have=NO;
 while((s=[x copyNextSampleBuffer])){@autoreleasepool{ double p=CMTimeGetSeconds(CMSampleBufferGetPresentationTimeStamp(s));
  if(!raw){if(CMSampleBufferGetNumSamples(s))printf("%.4f\n",p);}
  else{ while(have&&A+n/F<p-1e-4&&A+n/F<B){write(1,cur,0);size_t g=0,k=(size_t)W*H*4;while(g<k){ssize_t q=write(1,cur+g,k-g);if(q<=0)return 1;g+=q;}n++;}
   if(A+n/F>=B){CFRelease(s);break;}
   CVPixelBufferRef b=CMSampleBufferGetImageBuffer(s); if(b){CVPixelBufferLockBaseAddress(b,1);uint8_t*q=CVPixelBufferGetBaseAddress(b);size_t z=CVPixelBufferGetBytesPerRow(b);for(int y=0;y<H;y++)memcpy(cur+(size_t)y*W*4,q+y*z,W*4);CVPixelBufferUnlockBaseAddress(b,1);have=YES;}}
  CFRelease(s);}}
 if(raw)while(have&&A+n/F<B){size_t g=0,k=(size_t)W*H*4;while(g<k){ssize_t q=write(1,cur+g,k-g);if(q<=0)return 1;g+=q;}n++;}
 return 0;}}
