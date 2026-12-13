"""Hold a picture and its registered matte together in render-video.py."""


class PoseStrip:
    """Space poses across [start, stop) in output frames, independent of cuts."""

    def __init__(self, start, stop, poses):
        if any(type(x) is not int for x in (start, stop, poses)):
            raise ValueError("Expected integer frame bounds and pose count")
        span = stop - start
        if start < 0 or not 1 <= poses <= span:
            raise ValueError("Each pose needs at least one frame in a nonnegative interval")
        # Round absolute boundaries to nearest, ties forward. Never round a
        # step and accumulate it, or the last pose can miss the phrase ending.
        self.starts = tuple(start + (2 * i * span + poses) // (2 * poses)
                            for i in range(poses))
        self.stop = stop
        self._changes = frozenset(self.starts)

    def sample(self, frame, index, context):
        """Call once per frame in order. Return RGB bytes and optional gray bytes."""
        if self.stop > context["frame_count"]:
            raise ValueError("Pose strip extends past the render")
        state = context["state"]
        current = frame, context.get("visibility")
        if not self.starts[0] <= index < self.stop:
            state.pop(self, None)
            return current
        # The runtime clears state at each cut. Refresh immediately, even
        # partway through a hold, then rejoin the original grid.
        if self not in state or index in self._changes:
            state[self] = current
        return state[self]
