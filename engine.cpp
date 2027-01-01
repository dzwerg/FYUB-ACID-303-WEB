#include "dsp/rosic_Open303.h"
struct Voice:rosic::Open303 {
 using Table = rosic::MipMappedWaveTable;
 Table triangle, sine, pulse25, pulse125, octaveSaw;

 Voice() {
  // Prepare all mip levels once. Switching waves only changes a pointer and mix.
  triangle.setWaveform(Table::TRIANGLE);
  sine.setWaveform(Table::SINE);
  constexpr int length = 2048; // Open303 prototype table size
  double samples[length];
  for (int i = 0; i < length; ++i) samples[i] = i < length/4 ? .75 : -.25;
  pulse25.setWaveform(samples, length);
  for (int i = 0; i < length; ++i) samples[i] = i < length/8 ? .875 : -.125;
  pulse125.setWaveform(samples, length);
  for (int i = 0; i < length; ++i) {
   double phase = double(i) / length;
   samples[i] = .65 * (2*phase - 1) + .35 * (4*phase - (i < length/2 ? 1 : 3));
  }
  octaveSaw.setWaveform(samples, length);
 }

 void selectWave(int wave) {
  Table *first = &waveTable1;
  switch (wave) {
   case 2: first = &triangle; break;
   case 3: first = &sine; break;
   case 4: first = &pulse25; break;
   case 5: first = &pulse125; break;
   case 7: first = &octaveSaw; break;
  }
  oscillator.setWaveTable1(first);
  setWaveform(wave == 1 ? 1.0 : wave == 6 ? .5 : 0.0);
 }

 void gate(int n,int a,int s){
  if(n<0) releaseNote(0);
  else if(s) slideToNote(n,a);
  else triggerNote(n,a);
 }
};
static Voice *v;
static double drive,level;
extern "C" {
void init(int rate){v=new Voice; v->setSampleRate(rate);v->setVolume(-9);}
void params(int wave,double cut,double res,double env,double decay,double accent,int acid,double vol){
 v->selectWave(wave);v->setCutoff(cut);v->setResonance(res);v->setEnvMod(env);
 v->setDecay(decay);v->setAccent(accent);v->setSlideTime(acid?42:65);
 drive=acid?4:1;level=vol*.009;
}
void gate(int n,int a,int s){v->gate(n,a,s);}
double tick(){return level*tanh(drive*v->getSample());}
}
void* operator new(size_t n){return malloc(n);}
void* operator new[](size_t n){return malloc(n);}
void operator delete(void*p) noexcept{free(p);}
void operator delete[](void*p) noexcept{free(p);}
void operator delete(void*p,size_t) noexcept{free(p);}
void operator delete[](void*p,size_t) noexcept{free(p);}
