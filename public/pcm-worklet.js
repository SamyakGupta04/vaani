// Passes raw microphone samples to the page in blocks of 2048.
class PcmTap extends AudioWorkletProcessor {
  constructor() {
    super()
    this.block = new Float32Array(2048)
    this.size = 0
  }

  process(inputs) {
    const channel = inputs[0] && inputs[0][0]
    if (channel) {
      for (let i = 0; i < channel.length; i++) {
        this.block[this.size++] = channel[i]
        if (this.size === this.block.length) {
          this.port.postMessage(this.block.slice(0))
          this.size = 0
        }
      }
    }
    return true
  }
}

registerProcessor('pcm-tap', PcmTap)
